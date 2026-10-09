from datetime import datetime
from random import sample
import json

# Django imports
from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.mail import send_mail
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404, render
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.contrib.sites.shortcuts import get_current_site
from django.utils.encoding import force_bytes, force_text
from django.db.models import Value
from django.db.models.functions import Concat
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.template.loader import render_to_string

# Third-party imports
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework import viewsets, status
from rest_framework.response import Response

# App-specific imports
from users.models import User
from journeys.models import SubmittedJourney, SubmittedQuest, JourneyQuests
from journeys.serializers import *
# from journeys.serializers import JourneySerializer
from questdata.serializers import FeedbackSerializer
from users.serializers import UserMetaSerializer
from notifications.expo import send_push_message
from taggit.managers import TaggableManager
from taggit.models import Tag
from .tokens import account_activation_token
from .models import UserMeta
from questdata.models   import *
User = get_user_model()


@receiver(post_save, sender=settings.AUTH_USER_MODEL)
def create_token(sender, instance=None, created=False, **kwargs):
    if created:
        Token.objects.create(user=instance)

@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def is_valid_token(request):
    return Response({'valid': True})

@api_view(['GET'])
@permission_classes([])
def is_active(request):
    name = request.GET.get('username')
    user = User.objects.filter(username=name).first()
    if user:
        return Response({'active': user.is_active})
    return Response({'active': 'Unsuccessful'})

@api_view(['POST'])
@permission_classes([])
def register(request):
    em = request.data["email"]
    um = request.data["username"]
    phone = request.data.get("phone_number")  # Use .get() to handle missing data gracefully

    # Check if the username or email is already in use
    if User.objects.filter(username=um).exists():
        return Response({"response": "This username is already taken by another account."}, status=400)
    elif User.objects.filter(email=em).exists():
        return Response({"response": "An account is already registered with this email address."}, status=400)
    
    # Check if the phone number is already in use, but only if it is provided
    if phone and UserMeta.objects.filter(phone_number=phone).exists():
        return Response({"response": "An account is already registered with this phone number."}, status=400)

    # Create and save the user if all checks pass
    user = User.objects.create_user(
        username=um,
        email=em,
        password=request.data["password"]
    )
    user.is_active = False
    user.save()

    # Save user meta information, including phone number if provided
    UserMeta.objects.create(
        user=user,
        firstname=request.data["firstname"],
        lastname=request.data["lastname"],
        age=request.data["age"],
        sex=request.data["sex"],
        phone_number=phone if phone else None  # Handle optional phone number
    )

    current_site = get_current_site(request)
    mail_subject = 'Activate your Thrive account'
    message = render_to_string('email_template.html', {
        'user': user,
        'domain': current_site.domain,
        'uid': urlsafe_base64_encode(force_bytes(user.pk)),
        'token': account_activation_token.make_token(user),
    })
    to_email = em

    # Send confirmation email
    send_mail(mail_subject, message, 'bellwoodspw@gmail.com', [to_email], fail_silently=False)
    return Response({"response": 'Please confirm your email address to complete the registration'})


# Confirm user on data base, a user cannot login without this
def activate(request, uidb64, token):
    User = get_user_model()
    try:
        uid = force_text(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except(TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    # Checks that activation token is valid
    if user is not None and account_activation_token.check_token(user, token):
        user.is_active = True
        user.save()
        return render(request, 'confirmed.html')
    else:
        return render(request, 'timeout.html')

@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def get_preferred_notification_time(request):
    return Response(
        {"time": UserMeta.objects.get(user=request.user).pref_alert_time})

# Call this function with any text input - search by phone number, name, username
# This function will return a list of all users that match the search.
@api_view(['POST'])
@permission_classes([])
def get_users_with_search(request):
    t = request.data["to"]

    users_in_query = set()

    # Find all users whose username's prefix matches the query text (case-insensitive).
    matching_users_username = User.objects.filter(username__istartswith=t)
    for user in matching_users_username:
        users_in_query.add(user.username)

    # Find all users whose first and last name combined has a prefix matching the query text (case-insensitive).
    matching_users_name = User.objects.annotate(
        full_name=Concat('usermeta__firstname', Value(' '), 'usermeta__lastname')
    ).filter(full_name__istartswith=t)
    for user in matching_users_name:
        users_in_query.add(user.username)

    # Find all users whose last name followed by first name has a prefix matching the query text (case-insensitive).
    matching_users_reverse_name = User.objects.annotate(
        reverse_full_name=Concat('usermeta__lastname', Value(' '), 'usermeta__firstname')
    ).filter(reverse_full_name__istartswith=t)
    for user in matching_users_reverse_name:
        users_in_query.add(user.username)

    # Find all users whose phone number's prefix matches the query text (case-insensitive).
    matching_users_phone_number = User.objects.filter(usermeta__phone_number__istartswith=t)
    for user in matching_users_phone_number:
        users_in_query.add(user.username)

    users_list = list(users_in_query)

    return Response({"response": users_list})

# Call this function with a phone number input
# This function will return the username of the individual that has that phone number.
@api_view(['POST'])
@permission_classes([])
def get_user_with_phone_number(request):
    phone_number = request.data["phone_number"]

    try:
        user_meta = UserMeta.objects.get(phone_number=phone_number)
        return Response({"response" : user_meta.user.username})
    except UserMeta.DoesNotExist:
        return Response({"response" : 'No such user'}, status=404)

# Call this function with a username, then it will return the first and last name of the user with that username.
@api_view(['POST'])
@permission_classes([])
def get_name_with_username(request):
    username = request.data["username"]

    try:
        user = User.objects.get(username=username)
        user_meta = UserMeta.objects.get(user=user)
        return Response({"response" : f"{user_meta.firstname} {user_meta.lastname}"})
    except User.DoesNotExist:
        return Response({"response" : 'No such user'}, status=404)


@api_view(['POST'])
@permission_classes([])
def send_buddy_request(request):
    f = request.data["from"]
    t = request.data["to"]
    fu = User.objects.get(username=f)
    for friend in fu.buddy.all():
        if friend.username == t:
            return Response({"response" : 'Already buddy!'})
    if User.objects.filter(username=t).count() > 0:
        tu = User.objects.get(username=t)
        if tu != fu:
            if Buddy_Request.objects.filter(from_user=fu, to_user=tu):
                return Response({"response" : 'Buddy request already sent!'})

            elif Buddy_Request.objects.filter(from_user=tu, to_user=fu):
                buddy_request = Buddy_Request.objects.get(from_user=tu, to_user=fu)
                fu.buddy.add(tu)
                tu.buddy.add(fu)
                buddy_request.delete()
                return Response({"response" : 'Buddies!'})

            else:
                buddy_request = Buddy_Request(from_user=fu, to_user=tu)
                buddy_request.save()
                if tu.expo_token != "" and tu.expo_token is not None:
                    send_push_message(tu.expo_token, "You got a buddy request from " + fu.username + "!")
                return Response({"response" : 'Buddy request sent!'})
        else:
            return Response({"response" : 'Same User'})
    else:
        return Response({"response" : 'No such user'})

@api_view(['POST'])
@permission_classes([])
def accept_buddy_request(request):
    f = request.data["from"]
    t = request.data["to"]
    fu = User.objects.get(username=f)
    tu = User.objects.get(username=t)
    buddy_request = Buddy_Request.objects.get(from_user=fu, to_user=tu)
    fu.buddy.add(tu)
    tu.buddy.add(fu)
    buddy_request.delete()
    if Buddy_Request.objects.filter(from_user=tu, to_user=fu):
        buddy_request = Buddy_Request.objects.get(from_user=tu, to_user=fu)  
        buddy_request.delete()
    return Response({"response" : 'Buddy Request Accepted!'})

@api_view(['POST'])
@permission_classes([])
def reject_buddy_request(request):
    f = request.data["from"]
    t = request.data["to"]
    fu = User.objects.get(username=f)
    tu = User.objects.get(username=t)
    buddy_request = Buddy_Request.objects.get(from_user=fu, to_user=tu)
    buddy_request.delete()
    return Response({"response" : 'Buddy Request Rejected!'})


@api_view(['POST'])
@permission_classes([])
def fetch_buddy_request(request):
    u = request.data["user"]
    user = User.objects.get(username=u)
    
    brs = Buddy_Request.objects.filter(to_user=user)
    buddy_requests = []

    for br in brs:
        buddy_requests.append(br.from_user.username)

    return Response({"requests": buddy_requests})

@api_view(['POST'])
@permission_classes([])
def fetch_buddy(request):
    username = request.data["user"]
    
    user = User.objects.get(username=username)
    possible = user.buddy.all()
    buddies = []
    for bud in possible:
        buddies.append(bud.username)

    return Response({"requests": buddies})

@api_view(['POST'])
@permission_classes((IsAuthenticated,))
def set_preferred_notification_time(request):
    meta = UserMeta.objects.get(user=request.user)
    meta.pref_alert_time = datetime.strptime(request.data["time"],
                                             "%H:%M:%S").time()
    meta.save()
    return Response({"time": meta.pref_alert_time})

# Set the user's phone number
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_phone_number(request):
    meta = UserMeta.objects.get(user=request.user)
    
    # Validate the input
    phone_number = request.data.get("phone_number", None)
    if not phone_number:
        return Response({"error": "Phone number is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        phone_number = int(phone_number)
    except ValueError:
        return Response({"error": "Phone number must be a valid integer."}, status=status.HTTP_400_BAD_REQUEST)

    meta.phone_number = phone_number
    meta.save()

    return Response({"message": "Phone number updated successfully.", "phone_number": meta.phone_number}, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def get_user_meta(request):
    meta = UserMeta.objects.get(user=request.user)

    serializer = UserMetaSerializer(instance=meta)
    return Response(serializer.data)


# @api_view(['GET'])
# @permission_classes((IsAuthenticated,))
# def set_user_meta(request):
#     meta = UserMeta.objects.get(user=request.user)
#
#     serializer = UserMetaSerializer(instance=meta)
#     return Response(serializer.data)


@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def is_admin(request):
    return Response({"status": request.user.is_staff})


@api_view(['POST', 'DELETE'])
@permission_classes((IsAuthenticated,))
def active_journeys(request, jid):
    user = request.user
    if request.method == "POST":
        from progress.views import start_journey
        start_journey(user, jid)
        user.active_journeys.add(Journey.objects.get(id=jid))
        return Response({"response": 'Success'})
    elif request.method == "DELETE":
        user.active_journeys.remove(Journey.objects.get(id=jid))
        return Response({"response": 'Success'})


@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def get_active_journeys(request):
    user = request.user
    if request.method == "GET":
        lst = user.active_journeys.all()
        jsonObj = []
        for j in lst:
            data = JourneySerializer(instance=j, context={'request': request}).data
            quests = []
            for i in range(1, len(data["quests"])+1):
                jq = JourneyQuests.objects.get(journey=j, order=i)
                quests.append(jq.quest)
            Qserializer = QuestSerializer(quests, many=True, context={'request': request})
            data['quests'] = Qserializer.data
            jsonObj.append(data)
        return Response(jsonObj)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_random_non_buddy(request):
    """Searches for a random user that is not a buddy of the requesting user
    and responds the username for that user.

    The purpose of this is to allow for the random matching of accountability
    buddies without giving any user access to all user data.
    """
    related_users = [request.user] + list(request.user.buddy.all())
    non_buddy_usernames = User.objects.exclude(username__in=related_users) \
                                      .values_list('username', flat=True)

    if not non_buddy_usernames.exists():
        # There are no users who are not buddies with this user
        return Response({"details": "No random buddy match."})

    # Take a random username from this list, as it is non-empty
    random_match = sample(list(non_buddy_usernames), 1).pop()
    return Response({"username": random_match})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_expo_token(request):
    user = request.user

    user.expo_token = request.data["expo_token"]
    user.save()
    response = {
            "details": "Expo token added to table!"
        }
    
    return Response(response, status=200)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_user_interests(request):
    """ Given a request that specifies a user and a list of interests, update the
    corresponding user meta to reflect those interests.
    """
    # Obtain the user meta object for the user in the request
    meta = UserMeta.objects.get(user=request.user)

    # Set the interests of this user to be the ineterests specified within the request
    meta.interests = request.data["interests"]
    meta.save()

    return Response({"interests": meta.interests})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_interests(request):
    """ Return the list of interests currently held by this user.
    """
    # Obtain the user's meta and return the values held in the interest attribute
    meta = UserMeta.objects.get(user=request.user)
    meta_data = UserMetaSerializer(instance=meta).data
    return Response(meta_data["interests"])

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def playlist(request):
    # Get the playlist for the authenticated user
    user = request.user

    playlist = Playlist_Object.objects.filter(user=user)
    lst = []
    for playlist_object in playlist:
        data = QuestSerializer(instance=playlist_object.quest, context={'request': request}).data
        data['loop'] = playlist_object.loop
        data['time_added'] = playlist_object.time_added
        data['is_user_quest'] = False
        lst.append(data)
    user_playlist = User_Playlist_Object.objects.filter(user=user)
    for user_playlist_object in user_playlist:  
        data = SubmittedPlaylistQuestSerializer(instance=user_playlist_object.quest, context={'request': request}).data
        data['loop'] = user_playlist_object.loop
        data['time_added'] = user_playlist_object.time_added
        data['video'] = ''
        data['tags'] = []
        data['is_user_quest'] = True
        lst.append(data)
    return Response(lst)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_user_quest_to_playlist(request, quest_id):

    # if request.data["loop"] < -1 or request.data["loop"] == 0:
    #     return Response({"error": "Invalid loop value. Must be positive int or -1"})

    user = request.user
    quest = get_object_or_404(Quest, id=quest_id)
    playlist = Playlist_Object.objects.filter(user=user)

    # if request.data["loop"] == -1:

    for playlist_object in playlist:
        if playlist_object.quest == quest:

            return Response({"error": "You have already added this to your playlist."})
            # playlist_object.loop += 1
            # playlist_object.save()
            
    
    Playlist_Object(user=request.user, quest=quest, time_added=datetime.now(), loop=1).save()

    # if request.data["loop"] != -1:
    #     exists = False
    #     for playlist_object in playlist:
    #         if playlist_object.quest == quest:
    #             playlist_object.loop = request.data["loop"]
    #             playlist_object.save()
    #             exists = True
        
    #     if not exists:
    #         return Response({"error": "Trying to add loop value to quest not in playlist. Add the quest first then add loop value"})

    return Response({"Sucess": "sucessfully added"})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_user_submittedquest_to_playlist(request, quest_id):

    user = request.user
    quest = get_object_or_404(SubmittedQuest, id=quest_id)
    playlist = User_Playlist_Object.objects.filter(user=user)

    for playlist_object in playlist:
        if playlist_object.quest == quest:

            return Response({"error": "You have already added this to your playlist."})
    
    User_Playlist_Object(user=request.user, quest=quest, time_added=datetime.now(), loop=1).save()

    return Response({"Sucess": "sucessfully added"})

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_playlist_quest(request, quest_id):

    user = request.user
    body_unicode = request.body.decode('utf-8')
    body = json.loads(body_unicode)
    is_user_quest = body['is_user_quest']
    if is_user_quest:
        quest = get_object_or_404(SubmittedQuest, id=quest_id)
        playlist = User_Playlist_Object.objects.filter(user=user)
    else:
        quest = get_object_or_404(Quest, id=quest_id)
        playlist = Playlist_Object.objects.filter(user=user)
    

    for playlist_object in playlist:
        if playlist_object.quest == quest:
            # playlist_object.loop -= 1
            # playlist_object.save()
            # if playlist_object.loop <= 0:
            playlist_object.delete()
            return Response({"Sucess: sucessfully deleted"})
    return Response({"error": "Trying to delete a quest not in playlist"})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_shared_user_quest(request, quest_id):
    user = request.user
    quest = get_object_or_404(SubmittedQuest, id=quest_id)

    # Check if the quest is already in the user's submitted quests
    if SubmittedQuest.objects.filter(name=quest.name, user_name=user.username).count() > 0:
        return Response({"error": "Quest already in user's submitted quests"})

    try:
        # Try to access quest.media to see if a file is associated with it
        quest.media.file
        media = quest.media
    except ValueError:
        # If no file is associated with it, set quest.media to None
        media = None
    
    # Add the quest to the user's submitted quests with is_shared set to True
    # This way, if the owner of the quest deletes it, it will not be deleted 
    # from this user's shared quests (as requested by Robbie) 
    serializer = SubmittedQuestSerializer(data={
        "name": quest.name,
        "description": quest.description,
        "journey": quest.journey,
        "order": quest.order,
        "media": media,
        "survey_question": quest.survey_question,
        "estimated_time": quest.estimated_time,
        "difficulty": quest.difficulty,
        "approved": False,
        "for_main": False,
        "email": user.email,
        "user_name": user.username,
        "numeric_description": quest.numeric_description,
        "numeric_unit": quest.numeric_unit,
        "is_shared": True
    })

    if serializer.is_valid():
        serializer.save()
        return Response({"sucess": "sucessfully added"})

    return Response({"error": "Failed to add quest to user's submitted quests"})


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_user_submitted_quest(request, quest_id):
    user = request.user
    quest = get_object_or_404(SubmittedQuest, id=quest_id)
    if quest.user_name == user.username:
        quest.delete()
        return Response({"response": "Sucessfully deleted"})
    return Response({"response": "Unsuccessful. Quest does not belong to user."})
    

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_email(request):
    """ Return this user's email.
    """
    user_email = request.user.email
    return Response({"email": user_email})
    

@csrf_exempt
def reset_password(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        email = data.get('email')
        # Find the user by email
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return JsonResponse({'response': 'Unsuccessful'}, status=400)

        # Generate a password reset token
        token = default_token_generator.make_token(user)
        uidb64 = urlsafe_base64_encode(force_bytes(user.pk))

        # Send email with password reset link
        reset_link = f'https://thrive-testing.herokuapp.com/api/auth/reset/{uidb64}/{token}/'
        send_mail(
            'Password Reset',
            f'''
            Hello {user.username},

            You are receiving this email because there has been an attempt to reset your Thrive account password. 
            If you requested this, please click the link below to reset your password. Otherwise, you may safely ignore this email. 
            {reset_link}

            Thank you for using our app! 

            Sincerely,
            The Bellwoods team

            ''',
            '',
            [user.email],
            fail_silently=False,
        )

        return JsonResponse({'response': 'Successful'})

    return JsonResponse({'response': 'Unsuccessful'})


"""
Helper function to delete a user from the database and all related data.
Used by both internal and external delete user endpoints.
"""
def _delete_user_and_related_data(user):
    # Delete the user's submitted quests and journeys (which isn't connected to the user table)
    SubmittedQuest.objects.filter(user_name=user.username).delete()
    SubmittedJourney.objects.filter(user_name=user.username).delete()
    # Delete the user from the User table, which cascades to all other tables using user id
    user.delete()


"""
Delete the user from the database. This action is irreversible as it removes all user
data from the database, with the exception of the user created quests that have been
approved, and the messages sent by the user to keep chat for the other users intact.
"""
@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_user(request):
    user = request.user
    _delete_user_and_related_data(user)
    return Response({"response": "User deleted successfully."})


def delete_user_page(request):
    # template is under users
    return render(request, 'delete_user.html')


"""
Endpoint responsible for sending an email to the user with a link to confirm the deletion of their account
after their username has been provided through the delete user page.
"""
@api_view(['POST'])
@permission_classes([])
def external_delete_user(request):
    data = json.loads(request.body)
    username = data.get('username')
    user = get_object_or_404(User, username=username)

    current_site = get_current_site(request)

    # Generate a delete token
    token = default_token_generator.make_token(user)
    uidb64 = urlsafe_base64_encode(force_bytes(user.pk))
    send_mail(
        'Delete Thrive Account',
        f'''
        Hello {user.username},

        You are receiving this email because there is an attempt to delete your Thrive account. 
        If you requested this, please click the link below to permanently delete your account. Otherwise, you may safely ignore this email. 
        PLEASE NOTE: Clicking this link will permanently delete your account and all associated data. Only click this link if you are sure you want to delete your account. 
        https://{current_site.domain}/api/auth/delete/{uidb64}/{token}/

        Thanks for using our app! 

        The Bellwoods team

        ''',
        '',
        [user.email],
        fail_silently=False,
    )
    return JsonResponse({'response': 'Successful'})


"""
Endpoint that is hit when the user clicks the link in the email to confirm the deletion of their account.
This endpoint deletes the user from the database and all related data.
This action is irreversible, as outlined in the email sent to the user.
"""
def confirm_delete(request, uidb64, token):
    User = get_user_model()
    try:
        uid = force_text(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except(TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    # Checks that activation token is valid
    if user is not None and default_token_generator.check_token(user, token):
        _delete_user_and_related_data(user)
        return render(request, 'successfully_deleted.html')
    else:
        return render(request, 'expired.html')
