import csv
from collections import OrderedDict

from django.http import HttpResponse
from django.shortcuts import render

from django.db import connection

# Create your views here.
from rest_framework.decorators import permission_classes, api_view
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from journeys.models import Quest, SubmittedQuest
from progress.models import Progress
from questdata.models import QuestFeedback, SubmittedQuestFeedback
from questdata.serializers import FeedbackSerializer, SubmittedFeedbackSerializer
from users.models import User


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
            serialized_q["journey"] = "Playground/Playlist"
        serialized_q["quest_name"] = q.quest.name
        serialized_q["quest_numeric_description"] = q.quest.numeric_description
        serialized_q["quest_numeric_unit"] = q.quest.numeric_unit
        serialized.append(serialized_q)
        #return Response(serialized)
    data = SubmittedQuestFeedback.objects.filter(user=user)
    print(len(data), " len data")
    for q in data:
        serialized_q = SubmittedFeedbackSerializer(instance=q).data
        serialized_q["journey"] = "Your Quests/Playlist"
        serialized_q["quest_name"] = q.quest.name
        serialized_q["quest_numeric_description"] = q.quest.numeric_description
        serialized_q["quest_numeric_unit"] = q.quest.numeric_unit
        serialized.append(serialized_q)
    print(len(serialized), " serialized")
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
