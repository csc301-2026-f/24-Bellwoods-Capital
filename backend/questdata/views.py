import csv
import itertools
import random
from collections import OrderedDict

from django.http import HttpResponse
from django.shortcuts import render

from django.db import connection

# Create your views here.
from rest_framework.decorators import permission_classes, api_view
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from journeys.models import Quest, SubmittedQuest, QuestType, BUILTIN_TYPE_LABEL, DEFAULT_TYPE_LABEL, AccessibleBy
from progress.models import Progress
from questdata.models import QuestFeedback, SubmittedQuestFeedback, UserQuestTypesRelevancyScore, AIGeneratedUserQuestFeedback
from questdata.serializers import FeedbackSerializer, SubmittedFeedbackSerializer, AIGeneratedUserQuestFeedbackSerializer
from journeys.serializers import QuestSerializer, SubmittedQuestSerializer
from users.models import User

def create_type_probabilities(user):
    """
    Creates and returns a dictionary that maps the different quest types to their probabilities
    (normalized versions of relevancy scores to add to 1). Then, this function turns this into a cumulative
    probability distribution by using itertools.accumulate()
    """
    result = {}
    relevancy_scores = []

    for value in QuestType.values:
        score_record, _ = UserQuestTypesRelevancyScore.objects.get_or_create(user=user, type=value)

        score = score_record.relevancy_score
        relevancy_scores.append(score)
        result[value] = score

    total = sum(relevancy_scores)
    divided_results = {k : v / total for k, v in result.items()}
    # Sort the divided_results dictionary according to the values
    # (which contain the scores) in ascending order
    sorted_results = dict(sorted(divided_results.items(), key=lambda item: item[1]))

    values, probabilities = zip(*sorted_results.items())
    values = list(values)
    probabilities = list(probabilities)

    cumulative_probabilities = itertools.accumulate(probabilities)

    return dict(zip(values, cumulative_probabilities))

def create_object_pool(limit):
    """
    Creates and returns an "object pool", a dictionary mapping all the types of quests to a list of them
    All the lists contain at most <limit> items. This is done in order to avoid loading all of the quests
    into memory at the same time.

    """

    result = {}

    for value in QuestType.values:
        # For builtins, get from the Quest objects pool. Quest objects are not meant to have
        # any other type
        if value == BUILTIN_TYPE_LABEL:
            result[value] = list(Quest.objects.order_by('?')[:limit])
        else:
            result[value] = list(SubmittedQuest.objects.filter(type=value,
                                                               access=AccessibleBy.EVERYONE,
                                                               is_shared=True).
                                 order_by('?')[:limit])

    return result

def pick_pool_helper(quest_list, type_label, object_pool):
    """
    A helper function that helps with picking from the pool. Assumes that quest_list is not empty,
    and that type_label is an actual valid label in the pool.
    """

    random_index = random.randint(0, len(quest_list) - 1)

    picked_quest = quest_list.pop(random_index)

    object_pool[type_label] = quest_list

    return picked_quest

def pick_from_pool(object_pool, type):
    """

    This is the function that does the picking from the pool. Once a quest is picked from the pool,
    it is removed. This, along with quests not being able to have more than 1 type, is what ensures
    no duplicate outputs in the final result
    """

    quests = object_pool[type]

    # If the quests are empty, we fall back to picking from the list of default quests.
    if not quests:
        default_quests = object_pool[DEFAULT_TYPE_LABEL]

        # If the default quests are also empty, we fall back to
        # picking from the builtins as a final attempt
        if not default_quests:

            builtin_quests = object_pool[BUILTIN_TYPE_LABEL]
            # If the builtin quests are also empty, we return None.
            # This will signal to the caller to terminate the
            # picking process.
            if not builtin_quests:
                return None

            # On the other hand, if we have a pool of builtins to pick from, we pick one and return
            return pick_pool_helper(builtin_quests, BUILTIN_TYPE_LABEL, object_pool)

        # On the other hand, if we do have something to pick in the
        # default quests, we pick that and return it.
        # Note that, at this point, we have established that we can't pick from our intended
        # pool, and that we have something to pick from default quests
        return pick_pool_helper(default_quests, DEFAULT_TYPE_LABEL, object_pool)

    # At this point, we know that there is at least 1 quest in the quests that we picked, so we pick and
    # return one
    else:
        return pick_pool_helper(quests, type, object_pool)


def pick_quest(type_probabilities, object_pool, generated_number):
    """
    Given the probabilities, the quest pool, and a randomly generated number, pick a quest,
    remove it from the pool and return it.
    """
    value_list = list(type_probabilities.values())
    for i, (quest_type, probability) in enumerate(type_probabilities.items()):
        print("Entered for loop")
        # If we are at the first index, compare against 0 instead of the previous index
        if i == 0:
            if 0 <= generated_number < probability:
                return pick_from_pool(object_pool, quest_type)
        else:
            if value_list[i - 1] <= generated_number <= probability:
                return pick_from_pool(object_pool, quest_type)
    # Should never get here
    print("BUG DETECTED, pick_quest() should never reach here (unless the for loop wasn't entered in the first place)")
    return None


def pick_many_quests(user, limit):
    """
    Create all the necessary data and execute the recommendation algorithm

    """

    type_probabilities = create_type_probabilities(user)
    object_pool = create_object_pool(limit)
    results = []
    for _ in range(limit):
        generated_value = random.random()
        picked_quest = pick_quest(type_probabilities, object_pool, generated_value)
        if picked_quest:
            results.append(picked_quest)
        # If we don't have a quest to add, terminate and return immediately
        else:
            return results
    return results


@api_view(['GET'])
def get_recommendations_for_user(request, limit):
    recommendations = pick_many_quests(request.user, limit)
    serialized = []
    for quest in recommendations:
        if isinstance(quest, Quest):
            serialized.append(QuestSerializer(quest).data)
        elif isinstance(quest, SubmittedQuest):
            serialized.append(SubmittedQuestSerializer(quest).data)

    return Response(serialized, 200)



@api_view(['GET'])
def get_quest_data(request, qid):
    user = request.user
    quest = Quest.objects.get(id=qid)
    data = QuestFeedback.objects.get(quest=quest, user=user)
    if data:
        serializer = FeedbackSerializer(instance=data)
        return Response(serializer.data)

    return Response({"error": "no record found 1"})

@api_view(['GET'])
def get_history(request):
    print("get history")
    user = request.user
    data = QuestFeedback.objects.filter(user=user)
    serialized = []
    for q in data:
        serialized_q = FeedbackSerializer(instance=q).data
        if q.journey:
            serialized_q["journey"] = q.journey.name
        else:
            serialized_q["journey"] = "FeaturedQuests/FavouriteQuests"
        serialized_q["quest_name"] = q.quest.name
        serialized_q["quest_numeric_description"] = q.quest.numeric_description
        serialized_q["quest_numeric_unit"] = q.quest.numeric_unit
        serialized.append(serialized_q)
        #return Response(serialized)
    data = SubmittedQuestFeedback.objects.filter(user=user)
    print(len(data), " len data")
    for q in data:
        serialized_q = SubmittedFeedbackSerializer(instance=q).data
        serialized_q["journey"] = "Your Quests/FavouriteQuests"
        serialized_q["quest_name"] = q.quest.name
        serialized_q["quest_numeric_description"] = q.quest.numeric_description
        serialized_q["quest_numeric_unit"] = q.quest.numeric_unit
        serialized.append(serialized_q)
    print(len(serialized), " serialized")
    data = AIGeneratedUserQuestFeedback.objects.filter(user=user)
    print(len(data), " len data")
    for q in data:
        serialized_q = AIGeneratedUserQuestFeedbackSerializer(instance=q).data
        serialized_q["journey"] = "AI Generated Quests"
        serialized_q["quest_name"] = q.quest.name
        serialized_q["quest_numeric_description"] = q.quest.numeric_description
        serialized_q["quest_numeric_unit"] = q.quest.numeric_unit
        serialized.append(serialized_q)
    if len(serialized) != 0:
        return Response(serialized)
    
    
    return Response({"error": "hihihi"})

'''
Functions to get certain statistics 
'''
class Statistics:
    '''
    Helper function for similar operations: 
        most_frequent_quests and most_frequent_quests_within

    TODO: Currently not used as a helper, have to look into SQL injection 
        safety, since for _within we need to add an additional line to
        filter for dates.
    '''
    @staticmethod
    def frequent_quests(request, count):
        data = []
        print("Freq user id: ", request.user.id)
        for q in Quest.objects.raw(
                """
                SELECT quest_id AS id, journey_type, COUNT(quest_id) AS count 
                    FROM (
                        SELECT quest_id, 
                            CASE 
                                WHEN journey_id < 0 THEN 'submitted' 
                                ELSE 'base' 
                            END AS journey_type 
                        FROM (
                            SELECT *, -1 as journey_id FROM questdata_submittedquestfeedback
                            UNION (SELECT * from questdata_questfeedback)
                            ) t1
                        WHERE user_id = %s
                        ) t2
                    GROUP BY quest_id, journey_type
                    ORDER BY count DESC
                    LIMIT %s
                """, [request.user.id, count]
            ):
            # Get the quest information
            if (q.journey_type == "base"):
                quest = Quest.objects.get(id=q.id)
            else: # if q.journey_type == "submitted"
                quest = SubmittedQuest.objects.get(id=q.id)

            if (not quest):
                return Response({"error": "no record found 2"}, status=status.HTTP_404_NOT_FOUND)

            # Serialization (Manual since Quest model doesn't have count, and we
            # don't want to create another model for this)
            curr_row = OrderedDict()
            
            curr_row['name'] = quest.name
            curr_row['qid'] = q.id
            curr_row['count'] = q.count
            
            data.append(curr_row)

        return Response(data, status=status.HTTP_200_OK)

    '''
    Get the top count most frequent quests completed
    '''
    @api_view(['GET'])
    @permission_classes([IsAuthenticated])
    def get_most_frequent_quests(request, count):
        print(request.user.id)
        return Statistics.frequent_quests(request, count)

    '''
    Get the top count most frequent quest completed within [(today - days) to today]
    '''
    @api_view(['GET'])
    @permission_classes([IsAuthenticated])
    def get_most_frequent_quests_within(request, count, days):
        data = []
        for q in Quest.objects.raw(
                """
                SELECT quest_id AS id, journey_type, COUNT(quest_id) AS count 
                    FROM (
                        SELECT quest_id, 
                            CASE 
                                WHEN journey_id < 0 THEN 'submitted' 
                                ELSE 'base' 
                            END AS journey_type 
                        FROM (
                            SELECT *, -1 as journey_id FROM questdata_submittedquestfeedback
                            UNION (SELECT * from questdata_questfeedback)
                            ) t1
                        WHERE user_id = %s
                        AND
                            submit_time > (current_date - %s)
                        ) t2
                    GROUP BY quest_id, journey_type
                    ORDER BY count DESC
                    LIMIT %s
                """, [request.user.id, days, count]
            ):
            # Get the quest information
            if (q.journey_type == "base"):
                quest = Quest.objects.get(id=q.id)
            else: # if q.journey_type == "submitted"
                quest = SubmittedQuest.objects.get(id=q.id)

            if (not quest):
                return Response({"error": "no record found 3"}, status=status.HTTP_404_NOT_FOUND)

            # Serialization (Manual since Quest model doesn't have count, and we
            # don't want to create another model for this)
            curr_row = OrderedDict()
            # TODO in the future, since it is most likely we need to also 
            # request other quest information not just name, potentially add an OrderedDict
            # as one of the values with key 'quest'
            curr_row['name'] = quest.name
            curr_row['qid'] = q.id
            curr_row['count'] = q.count
            
            data.append(curr_row)

        return Response(data, status=status.HTTP_200_OK)

    '''
    Get the average ratings the user has left
    '''
    @api_view(['GET'])
    @permission_classes([IsAuthenticated])
    def get_avg_rating(request):
        # Executing custom SQL directly
        # from: https://docs.djangoproject.com/en/4.2/topics/db/sql/#executing-custom-sql-directly
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT 
                    AVG(feeling_rating) AS avg,
                    COUNT(id) as cnt
                FROM (
                        SELECT id, feeling_rating, user_id 
                            FROM questdata_submittedquestfeedback
                                UNION ALL (SELECT id, feeling_rating, user_id from questdata_questfeedback)
                     ) t1
                    WHERE user_id = %s
                """, [request.user.id]
            )
            row = cursor.fetchone()
            print(row)

        if (row):
            return Response({
                "cnt": row[-1],
                "avg": row[0] if row[0] else "n/a"
            })
        else:
            # TODO consider alternative returns
            return Response({
                "avg": "n/a",
                "cnt": 0
            })
        


@permission_classes(())
def download(request):
    if request.user.is_authenticated and request.user.is_staff:

        response = HttpResponse(content_type='text/csv')

        writer = csv.writer(response)
        writer.writerow(
            ['Username', 'Answer', 'Quest Rating', 'Feeling Rating'])

        for feedback in QuestFeedback.objects.all():
            writer.writerow((feedback.user.username, feedback.answer,
                             feedback.quest_rating, feedback.feeling_rating))

        response[
            'Content-Disposition'] = 'attachment; filename="quest_data.csv"'

        return response
    else:
        return HttpResponse('Unauthenticated')