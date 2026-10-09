import math
import datetime
from django.shortcuts import redirect, render
from rest_framework import status, generics

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import *
from .serializers import *
from users.models import User, UserTagScore, JourneyLog, QuestLog, Playlist_Object, User_Playlist_Object
from taggit.models import Tag
# from rest_framework.parsers import MultiPartParser, FormParser

from django.core.mail import send_mail
receiver_email = 'bellwoodspw@gmail.com'

# Endpoint for all journeys
@api_view(['GET', 'POST'])
@permission_classes(())
def journeys(request):
    if request.method == "GET": # Get all journeys
        try:
            user_tag_scores = User.objects.get(
                username=request.user).tag_scores

            lst = Journey.objects.all()
            jsonObj = []
            for j in lst:
                quests = j.quests.all()
                Qserializer = QuestSerializer(
                    quests, many=True, context={'request': request})
                data = JourneySerializer(instance=j, context={
                                         'request': request}).data
                data['quests'] = Qserializer.data

                # Calculating journey score
                score = 0

                all_tags = set()

                for quest in data['quests']:
                    quest_tags = set(quest['tags'])
                    all_tags = all_tags.union(quest_tags)

                for journey_tag in all_tags:
                    journey_tag_obj = Tag.objects.get(name=journey_tag)
                    try:
                        user_tag_obj = user_tag_scores.get(tag=journey_tag_obj)

                        score += user_tag_obj.score / user_tag_obj.count

                    except Exception as e:
                        score += 4.75

                # Apply penaly to the score based on when the user last finished the journey

                if JourneyLog.objects.filter(user=request.user, journey=j).exists():
                    curr_journey_log = JourneyLog.objects.get(
                        user=request.user, journey=j)
                    time_delta = datetime.date.today() - curr_journey_log.last_log
                    num_days = time_delta.days
                    if num_days <= 0:
                        score = score * 0.2
                    elif num_days <= 10:
                        # score_decay is between 0 and 1
                        score_decay = 0.5 + 0.5 * math.log10(num_days)
                        score = score * score_decay

                score = score / len(all_tags) if len(all_tags) > 0 else 4.75
                data["score"] = score

                jsonObj.append(data)

            jsonObj = sorted(jsonObj, key=lambda x: x["score"], reverse=True)

            return Response(jsonObj)

        except Exception as e:
            print(e)
            return Response({
                "error": "Something went wrong"
            })

    else: # Add a new journey to the database
        serializer = JourneySerializer(
            data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save()
        return Response(serializer.data)

# Endpoints for a specific journey
@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes(())
def journey(request, jid):
    if request.method == "GET": # Return a journey
        j = Journey.objects.get(id=jid)
        Jserializer = JourneySerializer(
            instance=j, context={'request': request})
        lst = j.quests.all()
        Qserializer = QuestSerializer(
            lst, many=True, context={'request': request})
        data = Jserializer.data
        data['quests'] = Qserializer.data
        return Response(data)
    elif request.method == "PUT": # Update info for a journey
        j = Journey.objects.get(id=jid)
        serializer = JourneySerializer(
            instance=j, data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save()
        return Response(serializer.data)
    else: # Delete a journey
        j = Journey.objects.get(id=jid)
        deleted = JourneySerializer(
            instance=j, context={'request': request}).data
        j.delete()
        return Response(deleted)

# Endpoints for quests within a journey
@api_view(['GET', 'POST'])
@permission_classes(())
def quests(request, jid):
    if request.method == "GET":     # Return all the quests in a journey
        j = Journey.objects.get(id=jid)
        lst = j.quests.all()
        serializer = QuestSerializer(
            lst, many=True, context={'request': request})
        return Response(serializer.data)
    else:   # Add a quest to the table.
        q = Quest(name=request.data["name"],
                  description=request.data["description"])
        q.save()
        serializer = QuestSerializer(instance=q, context={'request': request})
        return Response(serializer.data)

# Endpoints for a specific quest
@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes(())
def quest(request, *args, **kwargs):
    # Note: usually qid would be listed as a parameter of this view, however there
    # is a slight bug that does not allow this function to work without providing the jid of the
    # journey this quest belongs to - which is uneccesary information for this function to work.
    # As such, the parameters `*arg, **kwargs` are used as a temporary fix to obtain the qid without
    # running into an error.
    qid = kwargs.get('qid')

    if request.method == "GET":         # Return a specific quest
        q = Quest.objects.get(id=qid)
        Qserializer = QuestSerializer(instance=q, context={'request': request})
        return Response(Qserializer.data)
    elif request.method == "PUT":       # Update the information of that quest
        q = Quest.objects.get(id=qid)
        serializer = QuestSerializer(
            instance=q, data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save()
        return Response(serializer.data)
    else:   # Delete the quest object
        q = Quest.objects.get(id=qid)
        deleted = QuestSerializer(
            instance=q, context={'request': request}).data
        q.delete()
        return Response(deleted)

# Endpoint for returning all quests
@api_view(['GET'])
@permission_classes(())
def all_quests(request):
    quests = Quest.objects.all()
    data = QuestSerializer(instance=quests, many=True,
                           context={'request': request}).data

    try:
        user_tag_scores = request.user.tag_scores
    except Exception as e:
        print(e)

    for quest in data:
        tags = quest['tags']
        score = 0
        num_tags = len(tags)

        for tag in tags:
            tag_obj = Tag.objects.get(name=tag)
            try:
                user_tag_obj = user_tag_scores.get(tag=tag_obj)

                score += user_tag_obj.score / user_tag_obj.count

            except Exception as e:
                score += 4.75

        if num_tags == 0:
            score = 4.75

        # Calculate score decay
        quest_obj = Quest.objects.get(id=quest['id'])

        if QuestLog.objects.filter(user=request.user, quest=quest_obj).exists():
            curr_quest_log = QuestLog.objects.get(
                user=request.user, quest=quest_obj)
            time_delta = datetime.date.today() - curr_quest_log.last_log
            num_days = time_delta.days

            if num_days <= 0:
                score = score * 0.2

            elif num_days <= 10:
                # score_decay is between 0 and 1
                score_decay = 0.5 + 0.5 * math.log10(num_days)
                score = score * score_decay

        quest['score'] = score if num_tags > 0 else 4.75

    data = sorted(data, key=lambda x: x["score"], reverse=True)

    return Response(data)

# Endpoint for returning all of quests that a user created which HAVE NOT been shared
@api_view(['GET'])
@permission_classes(())
def user_quests(request):
    quests = SubmittedQuest.objects.filter(user_name=request.user.username, is_shared=False)
    data = SubmittedQuestSerializer(instance=quests, many=True,
                           context={'request': request}).data
    return Response(data)

# Endpoint for returning all of quests that a user created which HAVE been shared
@api_view(['GET'])
@permission_classes(())
def shared_quests(request):
    quests = SubmittedQuest.objects.filter(user_name=request.user.username, is_shared=True)
    data = SubmittedQuestSerializer(instance=quests, many=True,
                            context={'request': request}).data
    return Response(data)

# Endpoint for re-ordering quests in a journey (currently not used)
@api_view(['GET'])
@permission_classes(())
def re_order(request, jid):
    j = Journey.objects.get(id=jid)
    lst = j.quests.all()
    quests = QuestSerializer(lst, many=True, context={'request': request}).data
    new_order = request.GET.get('ids', '').split(',')

    for i in range(len(new_order)):
        qset = quests.filter(id=int(new_order[i]))
        if not qset:
            continue
        q = qset.first()
        q.order = i
        q.save()

    return redirect("/api/journeys/" + str(jid))

# Endpoint for user creating a journey
@api_view(['GET', 'POST'])
@permission_classes(())
def submit_journeys(request):
    if request.method == "GET": # Get a user-created journey
        journeys = SubmittedJourney.objects.all()
        serializer = SubmittedJourneySerializer(
            journeys, many=True, context={'request': request})
        return Response(data=serializer.data, status=status.HTTP_200_OK)
    else: # Add new user-created journey to database
        jserializer = SubmittedJourneySerializer(
            data=request.data, context={'request': request})
        questsss = request.data.get("quests").copy()
        for q in request.data.get("quests"):
            if q == {} or q["name"] == "" or q["description"] == "":
                questsss.remove(q)
            else:
                q["email"] = request.data.get("email")
                q["user_name"] = request.data.get("user_name")
        qserializer = SubmittedQuestSerializer(
            data=questsss, many=True, context={'request': request})
        if jserializer.is_valid() and qserializer.is_valid():
            new_journey = jserializer.save()
            # new_journey = SubmittedJourney.objects.get(name=jserializer.validated_data.get("name"),
            #                                            description=jserializer.validated_data.get("description"))
            new_id = new_journey.pk
            for q in questsss:
                q["journey"] = new_journey.pk
                qserializer = SubmittedQuestSerializer(
                    data=q, context={'request': request})
                if qserializer.is_valid():
                    qserializer.save()
                else:
                    return Response(qserializer.errors, status=status.HTTP_400_BAD_REQUEST)
            # notify_new_submission(request, "j", new_id)
            return Response(jserializer.data, status=status.HTTP_201_CREATED)
        return Response(jserializer.errors, status=status.HTTP_400_BAD_REQUEST)


# @api_view(["GET", "POST"])
# @permission_classes(())
# def new_quest(request):
#     if request.method == "GET":
#         quests = SubmittedQuest.objects.all()
#         serializer = SubmittedQuestSerializer(
#             quests, many=True, context={'request': request})
#         return Response(data=serializer.data, status=status.HTTP_200_OK)
#     else:
#         parser_classes = [MultiPartParser, FormParser]
#         # request.parsers = parser_classes
#         # data = parser_classes[0]().parse(request)
#         parser = MultiPartParser().parse(request)

#         # quest_data = request.data
#         quest_data = parser.data
#         # print(quest_data)
#         # questserializer = SubmittedQuestSerializer(
#         #     data=quest_data, context={'request': request})
#         questserializer = SubmittedQuestSerializer(
#             data=quest_data, context={'request': request}
#         )
        
#         if questserializer.is_valid():
#             questserializer.save()
#             notify_new_submission(request, "quest", questserializer.data['id'])
#             return Response(questserializer.data, status=status.HTTP_201_CREATED)
#         return Response(questserializer.errors, status=status.HTTP_400_BAD_REQUEST)

# Endpoint for user to create a new quest
class CreateNewQuestView(generics.CreateAPIView):
    serializer_class = SubmittedQuestSerializer

    def perform_create(self, serializer):
        instance: SubmittedQuest = serializer.save()
        if instance.for_main:
            notify_new_submission(instance, "quest", instance.id)

# Notify admin that a new quest was created
def notify_new_submission(instance, notif_type, id):
    if notif_type == "quest":
        message = f'User ({instance.user_name} has submitted a new quest with quest id ({id}).\nQuest:\n'
        message += str(instance.description)
        subject = "New user submitted quest!"
    else:
        message = "bruh"
        subject = "bruh"
    send_mail(subject, message, 'bellwoodspw@gmail.com',
              [receiver_email])


# Endpoint for updating a user-created quest (currently not used)
@api_view(["PATCH", "POST"])
@permission_classes(())
def update_user_quest(request, qid):
    try:
        quest = SubmittedQuest.objects.get(pk=qid)
    except Exception as e:
        return Response("Object not found", status=status.HTTP_404_NOT_FOUND)
    quest.approved = True
    quest.save()
    approved_quest = Quest(name=quest.name, description=quest.description,
                           estimated_time=request.data["estimated_time"],
                           difficulty=request.data["difficulty"])
    approved_quest.save()
    serializer = QuestSerializer(approved_quest, context={'request': request})
    try:
        quest_user = User.objects.get(username=quest.user_name)
        user_playlist_quest = User_Playlist_Object.objects.filter(user=quest_user, quest = quest)
        if user_playlist_quest.count() > 0:
            playlist_quest = Playlist_Object(user=quest_user,quest=approved_quest, time_added=datetime.now(), loop=1)
            playlist_quest.save()
            user_playlist_quest.delete()
            
    except Exception as e:
        return Response("Object not found", status=status.HTTP_404_NOT_FOUND) #Change this
    return Response(serializer.data, status=status.HTTP_202_ACCEPTED)

# Endpoint for updating a user-created journey (currently not used ?)
@api_view(["PATCH", "POST"])
@permission_classes(())
def update_user_journey(request, jid):
    j = SubmittedJourney.objects.get(pk=jid)
    og_approved = j.approved
    serializer = SubmittedJourneySerializer(
        j, data=request.data, partial=True, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        j = SubmittedJourney.objects.get(pk=jid)
        approved = j.approved

        # publish journey if it is approved
        if approved and og_approved:
            quest_pk_lst = []

            # add journey to Journey table
            new_journey = Journey(
                name=j.name, description=j.description, media=j.media)
            new_journey.save()

            # add associated quests to Quest table and create associated JourneyQuest objects
            for q in j.submitted_quests.all():
                q.approved = True
                q.save()
                new_quest = Quest(name=q.name, description=q.description,
                                  media=q.media, survey_question=q.survey_question)
                new_quest.save()

                quest_pk_lst.append(new_quest.pk)
                new_journey_quest = JourneyQuests(journey_id=new_journey.pk, quest_id=new_quest.pk,
                                                  order=q.order)
                new_journey_quest.save()

            # add quests to new_journey and save
            new_journey.quests.set(quest_pk_lst)
            new_journey.save()

            serializer = JourneySerializer(
                new_journey, context={'request': request})
            return Response(serializer.data, status=status.HTTP_202_ACCEPTED)
        serializer = SubmittedJourneySerializer(j)
        return Response(serializer.data, status=status.HTTP_202_ACCEPTED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
