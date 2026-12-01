import json
import logging
import re
import operator
from datetime import datetime
from functools import reduce
from random import sample

# Django imports
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
# Aliased: "from journeys.serializers import *" below re-exports rest_framework's ValidationError,
# which would otherwise replace this one and stop the email checks from catching invalid addresses.
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import EmailValidator
from django.contrib.sites.shortcuts import get_current_site
from django.core.mail import send_mail
from django.db.models import Q, Value
from django.db.models.functions import Concat
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.template.loader import render_to_string
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status, viewsets
# Third-party imports
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.views import ObtainAuthToken
from taggit.managers import TaggableManager
from taggit.models import Tag
import pytz

# App-specific imports
from achievements.views import achievements_for
from journeys.serializers import *
from journeys.views import made_by
from notifications.expo import send_push_to_user
from questdata.models import *
# from journeys.serializers import JourneySerializer
from users.serializers import UserMetaSerializer
from users.models import ProfileVisibility
from .tokens import account_activation_token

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
    # Check account activation using the username or email entered at sign-in.
    identifier = request.GET.get('identifier') or request.GET.get('username')
    user = None
    if identifier:
        user = User.objects.filter(username__iexact=identifier).first()
        if user is None:
            user = User.objects.filter(email__iexact=identifier).first()
    if user:
        return Response({'active': user.is_active})
    return Response({'active': 'Unsuccessful'})


class UsernameOrEmailTokenView(ObtainAuthToken):
    """Authenticate by username or email, then return the account's token."""

    def post(self, request, *args, **kwargs):
        # Resolve email addresses to the stored username expected by Django authentication.
        identifier = request.data.get('identifier') or request.data.get('username')
        password = request.data.get('password')
        user = None
        if identifier:
            user = User.objects.filter(username__iexact=identifier).first()
            if user is None:
                user = User.objects.filter(email__iexact=identifier).first()

        if user is None:
            return Response(
                {'non_field_errors': ['Unable to log in with provided credentials.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(
            data={'username': user.username, 'password': password}
        )
        serializer.is_valid(raise_exception=True)
        token, _ = Token.objects.get_or_create(user=serializer.validated_data['user'])
        return Response({'token': token.key, 'username': user.username})

@api_view(['POST'])
@permission_classes([])
def register(request):
    em = request.data["email"].strip()
    um = request.data["username"]
    phone = request.data.get("phone_number")  # Use .get() to handle missing data gracefully

    try:
        EmailValidator()(em)
    except DjangoValidationError:
        return Response({"response": "Enter a valid email address.", "field": "email"}, status=400)

    if not re.fullmatch(r"[A-Za-z0-9._@+-]{3,30}", um):
        return Response({
            "response": "Use 3 to 30 letters, numbers, dots, underscores, @ signs, plus signs or hyphens.",
            "field": "username",
        }, status=400)

    # Check if the username or email is already in use
    if User.objects.filter(username__iexact=um).exists():
        return Response({
            "response": "This username is already taken by another account.",
            "field": "username",
        }, status=400)
    elif User.objects.filter(email__iexact=em).exists():
        return Response({
            "response": "An account is already registered with this email address.",
            "field": "email",
        }, status=400)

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


@api_view(['GET'])
@permission_classes([])
def check_email_availability(request):
    email = request.query_params.get("email", "").strip()
    try:
        EmailValidator()(email)
    except DjangoValidationError:
        return Response({"available": False, "response": "Enter a valid email address."})

    if User.objects.filter(email__iexact=email).exists():
        return Response({
            "available": False,
            "response": "An account is already registered with this email address.",
            "field": "email",
        })
    return Response({"available": True})


# Confirm user on data base, a user cannot login without this
def activate(request, uidb64, token):
    User = get_user_model()
    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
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

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def set_username(request):
    user = request.user
    new_username = request.data.get("username", "").strip()

    if not new_username:
        return Response({"error": "Username is required."}, status=400)

    # Check if the new username already exists
    if User.objects.filter(username=new_username).exists():
        return Response({"error": "This username is already taken."}, status=400)

    # Update the user's username
    old_username = user.username
    user.username = new_username
    user.save()
    user.refresh_from_db()
    update_chat_names(user, old_username)

    return Response({"message": "Username updated successfully.", "username": user.username}, status=200)

def update_chat_names(user, old_username):
    """Helper function to update the chat names in the database when a user changes their username."""
    from inbox.models import Chat

    chats = Chat.objects.filter(members=user).distinct()
    for chat in chats:
        usernames = list(chat.members.values_list("username", flat=True))
        sorted_usernames = sorted(usernames)
        regenerated_name = ", ".join(sorted_usernames)

        # If the old chat name contains the old username, we force an update
        # This also ignores chats with a custom name
        if old_username not in chat.name:
            continue

        # Otherwise, update the name to reflect new usernames
        chat.name = regenerated_name
        chat.save()

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def set_display_name(request):
    user = request.user
    firstname = request.data.get("firstname", "").strip()
    lastname = request.data.get("lastname", "").strip()

    if not firstname or not lastname:
        return Response({"error": "Both first and last name are required."}, status=400)

    meta = UserMeta.objects.get(user=user)
    meta.firstname = firstname
    meta.lastname = lastname
    meta.save()

    return Response({
        "message": "Display name updated successfully.",
        "firstname": meta.firstname,
        "lastname": meta.lastname,
    }, status=200)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_profile_picture(request):
    if 'profile_picture' not in request.FILES:
        return Response({"error": "No image uploaded."}, status=400)

    meta = UserMeta.objects.get(user=request.user)
    meta.profile_picture = request.FILES['profile_picture']
    meta.save()
    meta.refresh_from_db()

    return Response({
        "message": "Profile picture uploaded successfully.",
        "profile_picture": meta.profile_picture.url
    }, status=200)


def signed_in_with_defaults(**defaults):
    """IsAuthenticated, but the 401 body also carries ``defaults``.

    The App Store build (1.4) reads ``requests`` / ``is_buddy`` from these
    responses without checking the status. A bare ``{"detail": ...}`` would
    hand it ``undefined`` (``newBuddyRequests.some`` throws), so a 401 still
    gives it an empty value to render.
    """
    class SignedIn(IsAuthenticated):
        def has_permission(self, request, view):
            if super().has_permission(request, view):
                return True
            exc = NotAuthenticated()
            # Set after construction so DRF keeps the values as they are
            # (passing them to the constructor turns False into "False").
            exc.detail = {"detail": NotAuthenticated.default_detail, **defaults}
            raise exc
    return SignedIn


# TODO(end of semester): delete signed_in_or_app_store_body and its uses once the App Store
# build (1.4) is replaced by one that signs in for every buddy call.
def signed_in_or_app_store_body(field, **defaults):
    """signed_in_with_defaults, plus the one signed-out call the App Store build (1.4) makes.

    That build sends ``Authorization: null`` to send/accept/reject_buddy_request and
    fetch_buddy_request, and names its own username in the body (``field``). Before sign-in was
    required these endpoints acted as that username, and the live app still depends on it. So a
    signed-out call that names an existing user acts as them, exactly as the backend did then.
    A signed-in call never does (the body is only checked against the token). Everything else still
    gets the 401: a call without that field, one naming an account that isn't verified yet, one
    without the literal ``Authorization: null`` header 1.4 sends (so plain scripts and scanners get
    nothing), and every call once settings.ALLOW_SIGNED_OUT_BUDDY_CALLS is turned off.
    """
    class SignedInOrAppStoreBody(signed_in_with_defaults(**defaults)):
        def has_permission(self, request, view):
            if (not request.user.is_authenticated and settings.ALLOW_SIGNED_OUT_BUDDY_CALLS
                    and request.META.get("HTTP_AUTHORIZATION") == "null"):
                name = request.data.get(field) if hasattr(request.data, "get") else None
                user = (User.objects.filter(username=name, is_active=True).first()
                        if isinstance(name, str) and name else None)
                if user is not None:
                    request.app_store_user = user
                    return True
            return super().has_permission(request, view)
    return SignedInOrAppStoreBody


def acting_user(request):
    """The signed-in user, or for the App Store build's signed-out calls, the user its body names.

    Raises NotAuthenticated rather than guessing when neither applies (e.g. a view that allows
    signed-out calls without SignedInOrAppStoreBody).
    """
    if request.user.is_authenticated:
        return request.user
    user = getattr(request, "app_store_user", None)
    if user is None:
        raise NotAuthenticated()
    return user


def acting_as_someone_else(request, field):
    """True when the body names a user other than the signed-in one.

    Older clients still send their own username in the body; it is only
    checked, never trusted. Leaving the field out is fine.
    """
    claimed = request.data.get(field)
    return claimed not in (None, "") and claimed != acting_user(request).username


def not_your_account(field):
    return Response(
        {"detail": f"'{field}' must be your own username."},
        status=status.HTTP_403_FORBIDDEN,
    )


@api_view(['POST'])
@permission_classes([signed_in_or_app_store_body("from")])
def send_buddy_request(request):
    """Send a buddy request from the signed-in user to ``to``."""
    if acting_as_someone_else(request, "from"):
        return not_your_account("from")
    t = request.data.get("to")
    if not t:
        return Response({"detail": "'to' is required."}, status=status.HTTP_400_BAD_REQUEST)
    fu = acting_user(request)
    if fu.buddy.filter(username=t).exists():
        return Response({"response" : 'Already buddy!'})
    tu = User.objects.filter(username=t).first()
    if tu is None:
        return Response({"response" : 'No such user'})
    if tu == fu:
        return Response({"response" : 'Same User'})
    if Buddy_Request.objects.filter(from_user=fu, to_user=tu).exists():
        return Response({"response" : 'Buddy request already sent!'})
    if Buddy_Request.objects.filter(from_user=tu, to_user=fu).exists():
        # They already asked us: sending back counts as accepting.
        fu.buddy.add(tu)
        tu.buddy.add(fu)
        Buddy_Request.objects.filter(from_user=tu, to_user=fu).delete()
        return Response({"response" : 'Buddies!'})
    Buddy_Request.objects.create(from_user=fu, to_user=tu)
    # The data lets the app open Buddy requests when this is tapped, and refresh them if it's open.
    send_push_to_user(tu, None, "You got a buddy request from " + fu.username + "!",
                      {"type": "buddy_request", "from": fu.username})
    return Response({"response" : 'Buddy request sent!'})


def incoming_request(request):
    """The request ``from`` someone to the signed-in user, or an error Response."""
    if acting_as_someone_else(request, "to"):
        return None, not_your_account("to")
    f = request.data.get("from")
    if not f:
        return None, Response({"detail": "'from' is required."}, status=status.HTTP_400_BAD_REQUEST)
    buddy_request = Buddy_Request.objects.filter(
        from_user__username=f, to_user=acting_user(request)
    ).select_related("from_user").first()
    if buddy_request is None:
        return None, Response({"detail": "No such buddy request."}, status=status.HTTP_404_NOT_FOUND)
    return buddy_request, None


@api_view(['POST'])
@permission_classes([signed_in_or_app_store_body("to")])
def accept_buddy_request(request):
    """Accept the buddy request ``from`` sent to the signed-in user."""
    buddy_request, error = incoming_request(request)
    if error:
        return error
    fu, tu = buddy_request.from_user, acting_user(request)
    fu.buddy.add(tu)
    tu.buddy.add(fu)
    # Drop both directions in case they had asked each other.
    Buddy_Request.objects.filter(from_user=fu, to_user=tu).delete()
    Buddy_Request.objects.filter(from_user=tu, to_user=fu).delete()
    return Response({"response" : 'Buddy Request Accepted!'})

@api_view(['POST'])
@permission_classes([signed_in_or_app_store_body("to")])
def reject_buddy_request(request):
    """Reject the buddy request ``from`` sent to the signed-in user."""
    buddy_request, error = incoming_request(request)
    if error:
        return error
    buddy_request.delete()
    return Response({"response" : 'Buddy Request Rejected!'})


@api_view(['POST'])
@permission_classes([signed_in_or_app_store_body("user", requests=[])])
def fetch_buddy_request(request):
    """Usernames of people who sent the signed-in user a buddy request."""
    if acting_as_someone_else(request, "user"):
        return not_your_account("user")
    brs = Buddy_Request.objects.filter(to_user=acting_user(request)).select_related("from_user")
    return Response({"requests": [br.from_user.username for br in brs]})

from django.utils.timezone import now
# The fetch time complexity of the functions below was improved with assistance from ChatGPT
@api_view(['POST'])
@permission_classes([signed_in_with_defaults(requests=[])])
def fetch_buddy(request):
    """The signed-in user's buddies."""
    if acting_as_someone_else(request, "user"):
        return not_your_account("user")
    user = request.user
    buddies_qs = user.buddy.select_related("usermeta").all()
    buddies = []
    start_of_month = now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    for bud in buddies_qs:
        meta = getattr(bud, "usermeta", None)
        if meta:
            profile_picture = meta.profile_picture.url if getattr(meta, "profile_picture", None) else None
            firstname = meta.firstname
            lastname = meta.lastname
            level = getattr(meta, "level", None)
            age = getattr(meta, "age", None)
            sex = getattr(meta, "sex", None)
            interests = meta.interests.names() if hasattr(meta, 'interests') else []
            monthly_xp = getattr(meta, "monthly_xp", None)
            xp_carryover = getattr(meta, "xp_carryover", None)
            last_month_xp = getattr(meta, "last_month_xp", None)
            last_reset = getattr(meta, "last_reset", None)
            level_xp_requirement = meta.get_level_xp_requirement() if hasattr(meta, 'get_level_xp_requirement') else None
            phone_number = getattr(meta, "phone_number", None)
        else:
            profile_picture = None
            firstname = bud.first_name or ""
            lastname = bud.last_name or ""
            level = None
            age = None
            sex = None
            interests = []
            monthly_xp = None
            last_month_xp = None
            last_reset = None
            xp_carryover = None
            level_xp_requirement = None
            phone_number = None
        buddies.append(hide_private_stats({
            "username": bud.username,
            "firstname": firstname,
            "lastname": lastname,
            "profile_picture": profile_picture,
            "level": level,
            "age": age,
            "sex": sex,
            "interests": interests,
            "monthly_xp" : monthly_xp,
            "last_month_xp": last_month_xp,
            "last_reset" : last_reset,
            "xp_carryover": xp_carryover,
            "level_xp_requirement": level_xp_requirement,
            "phone_number": phone_number,
        }, request.user, bud, meta))
    return Response({"requests": buddies})


@api_view(['POST'])
@permission_classes([signed_in_with_defaults(is_buddy=False)])
def fetch_buddy_by_username(request):
    """Whether ``buddy_username`` is a buddy of the signed-in user."""
    if acting_as_someone_else(request, "username"):
        return not_your_account("username")
    buddy_username = request.data.get("buddy_username")
    if not buddy_username:
        return Response({"is_buddy": False})
    is_buddy = request.user.buddy.filter(username=buddy_username).exists()
    return Response({"is_buddy": is_buddy})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def fetch_all_users(request):
    try:
        users = User.objects.select_related("usermeta").all()
        all_users = []
        print("Fetched users from DB:", users)
        for user in users:
            meta = getattr(user, "usermeta", None)
            
            if meta:
                profile_picture = meta.profile_picture.url if getattr(meta, "profile_picture", None) else None
                firstname = meta.firstname
                lastname = meta.lastname
                level = getattr(meta, "level", None)
                age = getattr(meta, "age", None)
                sex = getattr(meta, "sex", None)
                interests = meta.interests.names() if hasattr(meta, "interests") else []
                xp_carryover = getattr(meta, "xp_carryover", None)
                monthly_xp = getattr(meta, "monthly_xp", None)
                last_month_xp = getattr(meta, "last_month_xp", None)
                level_xp_requirement = meta.get_level_xp_requirement() if hasattr(meta, "get_level_xp_requirement") else None
            else:
                profile_picture = None
                firstname = user.first_name or ""
                lastname = user.last_name or ""
                level = None
                age = None
                sex = None
                interests = []
                monthly_xp = None
                last_month_xp = None
                xp_carryover = None
                level_xp_requirement = None

            all_users.append(hide_private_stats({
                "username": user.username,
                "firstname": firstname,
                "lastname": lastname,
                "profile_picture": profile_picture,
                "level": level,
                "age": age,
                "sex": sex,
                "interests": interests,
                "monthly_xp" : monthly_xp,
                "xp_carryover": xp_carryover,
                "last_month_xp": last_month_xp,
                "level_xp_requirement": level_xp_requirement,
            }, request.user, user, meta))
        
        return Response({"users": all_users})
    except Exception as e:
        print("fetch_all_users error:", str(e))
        return Response({"users": [], "error": str(e)}, status=500)

def allowed_to_access_full_profile(viewer, owner, meta):
    """Helper for fetch_user_by_username to check if a profile is viewable
    based on its privacy settings (everyone, buddies or only the owner) and friends list
    """
    if meta is None or meta.profile_visibility == ProfileVisibility.PUBLIC:
        return True
    if not viewer.is_authenticated:
        return False
    if viewer == owner:
        return True
    return meta.profile_visibility == ProfileVisibility.BUDDIES and owner.buddy.filter(pk=viewer.pk).exists()

# What user lists leave out for people whose profile is private to the viewer (a locked profile hides them too)
PRIVATE_STATS = ["level", "age", "sex", "monthly_xp", "last_month_xp", "last_reset", "xp_carryover",
                 "level_xp_requirement"]

def hide_private_stats(entry, viewer, owner, meta):
    """For user lists (buddy search, the leaderboards): blanks owner's stats in entry when viewer isn't
    allowed to see owner's full profile (#123). Name and photo stay, so people can still be found."""
    if meta and not allowed_to_access_full_profile(viewer, owner, meta):
        entry.update({key: None for key in PRIVATE_STATS if key in entry}, interests=[])
    return entry

def is_owner_or_buddy(viewer, owner):
    """True if viewer is owner or one of owner's buddies. Signed-out viewers never are."""
    return viewer.is_authenticated and (viewer == owner or owner.buddy.filter(pk=viewer.pk).exists())

def quests_on_profile(viewer, owner):
    """Helper for fetch_user_by_username to fetch the quests made by a user that they
    wish to share on their profile such as quests shown to everyone, or buddies and return who should it be visible to
    only you quests never show
    """
    access = [AccessibleBy.EVERYONE]
    if is_owner_or_buddy(viewer, owner):
        access.append(AccessibleBy.FRIENDS)
    # Quests made before created_by was added (migration 0011) only have the maker's username
    made_by_owner = Q(created_by=owner) | Q(created_by__isnull=True, user_name=owner.username)
    return SubmittedQuest.objects.filter(
        made_by_owner, is_shared=False, access__in=access).order_by("-id")

def favourites_on_profile(viewer, owner, request):
    """Helper for fetch_user_by_username

    returns the quests a user has favorited but only to the owner or a buddy and none to anyone else
    built in quests follow this completely but user made are a bit different

    for favorite user created quests it will be subject to the creators 
    privacy settings that is 

    if a favorited quest is set to everyone can see then it will display to anyone who can view a users favorite tab

    if a favorited quest is set to buddies then only the CREATOR and friends of the CREATOR can see it,
    and if the owner added it from someone else's share, the owner counts as the CREATOR

    no one can see it even if the owner hearts thier own only me quest
    """
    if not is_owner_or_buddy(viewer, owner):
        return None
    makers = [viewer, *viewer.buddies.all()]
    # made_by also matches quests made before created_by existed, by the maker's username
    visible = {saved.quest_id for saved in User_Playlist_Object.objects.filter(user=owner).select_related("quest")
               if saved.quest.access == AccessibleBy.EVERYONE
               or (saved.quest.access == AccessibleBy.FRIENDS and any(made_by(saved.quest, m) for m in makers))}
    # Built-in quests and quests people made are in separate tables, so their ids can be the same
    viewer_favourites = {
        False: set(Playlist_Object.objects.filter(user=viewer).values_list("quest_id", flat=True)),
        True: set(User_Playlist_Object.objects.filter(user=viewer).values_list("quest_id", flat=True)),
    }
    favourites = []
    for quest in favourite_quests(owner, request):
        if quest["is_user_quest"] and quest["id"] not in visible:
            continue
        quest["is_playlist"] = quest["id"] in viewer_favourites[quest["is_user_quest"]]
        del quest["loop"]
        del quest["time_added"]
        favourites.append(quest)
    return favourites

def buddy_request_status(viewer, other):
    """'sent' if the viewer asked the other user to be buddies, 'received' if the other user asked them."""
    if not viewer.is_authenticated or viewer == other:
        return None
    if Buddy_Request.objects.filter(from_user=viewer, to_user=other).exists():
        return "sent"
    if Buddy_Request.objects.filter(from_user=other, to_user=viewer).exists():
        return "received"
    return None


@api_view(['POST'])
@permission_classes([])
def fetch_user_by_username(request):
    try:
        username = request.data.get("username")
        if not username:
            return Response({"error": "Username not provided"}, status=400)
        user = User.objects.filter(username=username).first()
        if not user:
            return Response({"error": "User not found"}, status=404)
        meta = UserMeta.objects.filter(user=user).first()
        if meta:
            profile_picture = meta.profile_picture.url if getattr(meta, "profile_picture", None) else None
            firstname = meta.firstname
            lastname = meta.lastname
            level = getattr(meta, "level", None)
            xp_carryover = getattr(meta, "xp_carryover", None)
            level_xp_requirement = meta.get_level_xp_requirement() if hasattr(meta, "get_level_xp_requirement") else None
            pronouns = meta.pronouns or []
            bio = meta.bio or ""
        else:
            profile_picture = None
            firstname = user.first_name or ""
            lastname = user.last_name or ""
            level = None
            xp_carryover = None
            level_xp_requirement = None
            pronouns = []
            bio = ""
        if not allowed_to_access_full_profile(request.user, user, meta):
            return Response({"user": {
                "username": user.username,
                "firstname": firstname,
                "lastname": lastname,
                "profile_picture": profile_picture,
                "profile_visibility": meta.profile_visibility,
                "pronouns": pronouns,
                "bio": bio,
                "request_status": buddy_request_status(request.user, user),
            }})
        user_data = {
            "username": user.username,
            "firstname": firstname,
            "lastname": lastname,
            "profile_picture": profile_picture,
            "profile_visibility": meta.profile_visibility if meta else ProfileVisibility.PUBLIC,
            "level": level,
            "xp_carryover": xp_carryover,
            "level_xp_requirement": level_xp_requirement,
            "pronouns": pronouns,
            "bio": bio,
            "request_status": buddy_request_status(request.user, user),
            "public_quests": ProfileQuestSerializer(quests_on_profile(request.user, user), many=True,
                                                    context={"request": request}).data,
            "num_quests_completed": meta.num_quests_completed if meta else None,
            "monthly_xp": meta.monthly_xp if meta else None,
            "achievements": achievements_for(user, meta) if meta else [],
            "favourite_quests": favourites_on_profile(request.user, user, request),
        }
        return Response({"user": user_data})
    except Exception as e:
        print("fetch_user_by_username error:", str(e))
        return Response({"user": None, "error": str(e)}, status=500)


SUGGESTION_LIMIT = 20


def _suggestion_reason(person_id, received, mutuals, chats, interests):
    """Why someone is suggested, in a few words, or None for someone we only know is active."""
    if person_id in received:
        return "Wants to be your buddy"
    names = mutuals.get(person_id, [])
    if len(names) == 1:
        return f"Buddies with {names[0]}"
    if names:
        return f"{len(names)} mutual buddies"
    shared_chats = chats.get(person_id, [])
    if len(shared_chats) == 1:
        return f"In {shared_chats[0]} with you"
    if shared_chats:
        return f"In {len(shared_chats)} chats with you"
    shared = interests.get(person_id, [])
    if shared:
        return f"Also into {shared[0]}"
    return None


def _person(user, mutual_names, status, reason):
    meta = getattr(user, "usermeta", None)
    picture = getattr(meta, "profile_picture", None) if meta else None
    return {
        "username": user.username,
        "firstname": (meta.firstname if meta else user.first_name) or "",
        "lastname": (meta.lastname if meta else user.last_name) or "",
        "profile_picture": picture.url if picture else None,
        "mutual_count": len(mutual_names),
        "mutual_names": mutual_names[:2],
        "status": status,
        "reason": reason,
    }


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def suggested_buddies(request):
    """People to show on Add buddies, in one call, most relevant first.

    Only active accounts. Relevance: they asked to be your buddy, then mutual buddies, then group chats you share, then shared
    interests, then how active they are this month. Each person has a short "reason" (None when we only
    know they're active) and "status": "buddy", "sent" (you asked them), "received" (they asked you) or null.

    Without ?q: those people, leaving out buddies and people you've already asked, topped up with the most
    active other users. Also "pending": the people you've asked who haven't answered yet, newest first.
    With ?q: everyone whose username or name starts with it, buddies included, ranked the same way.
    """
    from inbox.models import Chat

    me = request.user
    query = (request.query_params.get("q") or "").strip()
    my_buddy_ids = set(me.buddy.values_list("id", flat=True))
    sent = set(Buddy_Request.objects.filter(from_user=me).values_list("to_user_id", flat=True))
    received = set(Buddy_Request.objects.filter(to_user=me).values_list("from_user_id", flat=True))

    # Who among my buddies is also a buddy of each person (buddy lists are one row per direction),
    # by first name for the "Buddies with Robbie" reason.
    mutuals = {}
    for buddy in me.buddy.select_related("usermeta").prefetch_related("buddy"):
        name = (getattr(getattr(buddy, "usermeta", None), "firstname", "") or "").strip() or buddy.username
        for friend in buddy.buddy.all():
            if friend.id != me.id:
                mutuals.setdefault(friend.id, []).append(name)

    # Group chats (3+ people) I'm in, by the other members.
    chats = {}
    for chat in Chat.objects.filter(members=me).prefetch_related("members"):
        members = list(chat.members.all())
        if len(members) < 3:
            continue
        for member in members:
            if member.id != me.id:
                chats.setdefault(member.id, []).append(chat.name)

    # Interests we share, by person.
    interests = {}
    my_meta = getattr(me, "usermeta", None)
    my_tags = set(my_meta.interests.names()) if my_meta else set()
    if my_tags:
        for meta in (UserMeta.objects.filter(interests__name__in=my_tags).exclude(user=me)
                     .prefetch_related("interests").distinct()):
            interests[meta.user_id] = sorted(set(meta.interests.names()) & my_tags)

    # Accounts that were never activated can't sign in to answer a request.
    people = User.objects.filter(is_active=True).exclude(id=me.id).select_related("usermeta")
    if query:
        people = people.annotate(
            full_name=Concat("usermeta__firstname", Value(" "), "usermeta__lastname"),
        ).filter(reduce(operator.or_, [Q(username__istartswith=query), Q(usermeta__firstname__istartswith=query),
                                       Q(usermeta__lastname__istartswith=query), Q(full_name__istartswith=query)]))
    else:
        related = set(mutuals) | set(chats) | set(interests) | received
        skip = my_buddy_ids | sent
        # Topped up with the most active other users, so there's always someone to show.
        active = (people.exclude(id__in=list(skip)).exclude(id__in=list(related))
                  .order_by("-usermeta__monthly_xp", "username")
                  .values_list("id", flat=True)[:SUGGESTION_LIMIT])
        people = people.exclude(id__in=list(skip)).filter(Q(id__in=list(related)) | Q(id__in=list(active)))

    def status_of(user):
        if user.id in my_buddy_ids:
            return "buddy"
        if user.id in received:
            return "received"
        if user.id in sent:
            return "sent"
        return None

    def rank(user):
        meta = getattr(user, "usermeta", None)
        score = (3 * len(mutuals.get(user.id, [])) + 2 * len(chats.get(user.id, []))
                 + len(interests.get(user.id, [])))
        return (user.id not in received, -score, -((meta.monthly_xp or 0) if meta else 0), user.username.lower())

    def describe(user):
        return _person(user, mutuals.get(user.id, []), status_of(user),
                       _suggestion_reason(user.id, received, mutuals, chats, interests))

    ranked = sorted(people.distinct()[:300], key=rank)[:SUGGESTION_LIMIT]
    data = {"users": [describe(u) for u in ranked]}
    if not query:
        asked = (Buddy_Request.objects.filter(from_user=me).exclude(to_user_id__in=my_buddy_ids)
                 .select_related("to_user__usermeta").order_by("-id")[:SUGGESTION_LIMIT])
        data["pending"] = [describe(r.to_user) for r in asked]
    return Response(data)


@api_view(['POST'])
@permission_classes((IsAuthenticated,))
def set_preferred_notification_time(request):
    meta = UserMeta.objects.get(user=request.user)
    meta.pref_alert_time = datetime.strptime(request.data["time"],
                                             "%H:%M:%S").time()
    meta.save()
    return Response({"time": meta.pref_alert_time})


def streak_reminder_settings_response(meta):
    return Response({"enabled": meta.streak_reminders_enabled,
                     "timezone": meta.timezone,
                     "time": meta.pref_alert_time})


@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def get_streak_reminder_settings(request):
    return streak_reminder_settings_response(UserMeta.objects.get(user=request.user))


# Accepts any of "enabled" (bool), "timezone" (IANA name, e.g. "America/Toronto")
# and "time" ("HH:MM:SS", the same value set_preferred_notification_time sets)
@api_view(['POST'])
@permission_classes((IsAuthenticated,))
def set_streak_reminder_settings(request):
    meta = UserMeta.objects.get(user=request.user)
    data = request.data
    if "enabled" in data:
        if not isinstance(data["enabled"], bool):
            return Response({"response": "enabled must be true or false."}, status=400)
        meta.streak_reminders_enabled = data["enabled"]
    if "timezone" in data:
        if not isinstance(data["timezone"], str) or data["timezone"] not in pytz.all_timezones_set:
            return Response({"response": "Unknown timezone."}, status=400)
        meta.timezone = data["timezone"]
    if "time" in data:
        try:
            meta.pref_alert_time = datetime.strptime(data["time"], "%H:%M:%S").time()
        except (TypeError, ValueError):
            return Response({"response": "time must be in HH:MM:SS format."}, status=400)
    meta.save()
    return streak_reminder_settings_response(meta)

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

    serializer = UserMetaSerializer(instance=meta, context={'request': request})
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
    # First search for a builtin journey and then user journey.
    journey = Journey.objects.filter(id=jid).first()
    if journey is not None:
        print("ACTIVATING A BUILTIN JOURNEY")
        return active_builtjourney(request, user, jid, journey)
    journey = SubmittedJourney.objects.filter(id=jid).first()
    if journey is not None:
        print("ACTIVATING A USER JOURNEY")
        return active_subjourney(request, user, jid, journey)
    print("FAILED TO ACTIVATE ANY JOURNEYS")
    return Response({"response": "Failure"})


def active_builtjourney(request,user, jid, journey):
    """Helper method for the active_journeys endpoint which handles the builtin
    journeys."""
    if request.method == "POST":
        from progress.views import start_journey
        start_journey(user,jid)
        user.active_journeys.add(journey)
        return Response({"response": "Success"})
    elif request.method == "DELETE":
        user.active_journeys.remove(journey)
        return Response({"response": "Success"})

def active_subjourney(request, user, jid, journey):
    """ Helper method for the active_journeys endpoint which handles the user
    generated journeys."""
    if request.method == "POST":
        from progress.views import start_submitted_journey
        start_submitted_journey(user,jid)
        user.active_subjourneys.add(journey)
        return Response({"response": "Success"})
    elif request.method == "DELETE":
        user.active_subjourneys.remove(journey)
        return Response({"response": "Success"})

@api_view(['GET'])
@permission_classes((IsAuthenticated,))
def get_active_journeys(request):
    user = request.user
    if request.method == "GET":
        lst = user.active_journeys.all()
        print("number of journeys user has active:" + str(len(lst)))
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
        lst = user.active_subjourneys.all()
        print("number of submitted journeys user has active:" + str(len(lst)))
        for j in lst:
            data = SubmittedJourneySerializer(instance=j, context={'request': request}).data
            quests = []
            for i in range(1, len(data["quests"])+1):
                try:
                    jq = SubmittedJourneyQuests.objects.get(journey=j, order=i)
                    quests.append(jq.quest)
                except Exception as e:
                    print("Could not find matching SubmittedJourneyQuest object for that quest.")
            Qserializer = QuestSerializer(quests, many=True, context={'request': request})
            data['quests'] = Qserializer.data
            print(str(data))
            jsonObj.append(data)
        #print(str(jsonObj))
        return Response(jsonObj)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_random_non_buddy(request):
    """Searches for a random user that is not a buddy of the requesting user
    and responds the username for that user.

    The purpose of this is to allow for the random matching of accountability
    buddies without giving any user access to all user data.
    """
    me = request.user
    # Leave out you, your buddies, people you've already asked, and accounts that were never activated.
    already_asked = Buddy_Request.objects.filter(from_user=me).values_list("to_user_id", flat=True)
    non_buddy_usernames = (User.objects.filter(is_active=True)
                           .exclude(id=me.id)
                           .exclude(id__in=me.buddy.values_list("id", flat=True))
                           .exclude(id__in=already_asked)
                           .values_list('username', flat=True))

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
def remove_buddy(request):
    try:
        to_remove = User.objects.get(username=request.data["to_remove"])
        request.user.buddy.remove(to_remove)
        to_remove.buddy.remove(request.user)
        return Response({"response": "Buddy removed successfully."}, status=200)
    except User.DoesNotExist:
        return Response({"response": "The user you are trying to remove does not exist."}, status=404)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def get_profile(request):
    # try:
    #     username = request.data["username"]
    #     user_meta = UserMeta.objects.get(user__username=username)
    #     user_serializer = UserMetaSerializer(user_meta, context={'request': request})
    #     queryset = SubmittedQuest.objects.filter(
    #         user_name=username,
    #         access__in=[1, 2],
    #     )
    #     public_quests = SubmittedQuestSerializer(queryset, many=True).data
    #     start_of_month = now().replace(day=1)
    #     monthly_completed = queryset.filter(submission_date__gte=start_of_month).count()
    #     data = user_serializer.data
    #     data['public_quests'] = public_quests
    #     data['quests_completed_this_month'] = monthly_completed
    #     return Response(data, status=200)
    # except Exception as e:
    #     print(e)
    #     return Response({"response": "something went wrong"}, status=400)
    username = request.data.get("user")
    friend = request.data.get("username")
    if not username:
        return Response({"requests": []})
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({"requests": []})
    possible = user.buddy.all()
    buddies = []
    for bud in possible:
        if bud.username == username:
            try:
                meta = UserMeta.objects.get(user=bud)
                profile_picture = meta.profile_picture.url if getattr(meta, "profile_picture", None) else None
                firstname = meta.firstname
                lastname = meta.lastname
                level = meta.level if hasattr(meta, "level") else None
            except UserMeta.DoesNotExist:
                profile_picture = None
                firstname = bud.first_name or ""
                lastname = bud.last_name or ""
                level = None
            buddies.append({
                "username": bud.username,
                "firstname": firstname,
                "lastname": lastname,
                "profile_picture": profile_picture,
                "level": level,
            })
    return Response({"requests": buddies})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_coins(request):
    try:
        usermeta = UserMeta.objects.get(user=request.user)
        return Response({"coins": usermeta.coins}, status=200)
    except UserMeta.DoesNotExist:
        return Response({"response": "user's meta doesnt exist for some reason"}, 400)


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

def favourite_quests(user, request):
    """the built in quests a user favourited then quests people made
    used to retrieve a users favorite quests 

    used by your own favourites list in your library (playlist) and by the favourites tab
    on your profile (favourites_on_profile)
    """
    playlist = Playlist_Object.objects.filter(user=user)
    lst = []
    for playlist_object in playlist:
        data = QuestSerializer(instance=playlist_object.quest, context={'request': request}).data
        data['loop'] = playlist_object.loop
        data['time_added'] = playlist_object.time_added
        data['is_user_quest'] = False
        data['is_shared'] = False
        data['is_playlist'] = True
        lst.append(data)
    user_playlist = User_Playlist_Object.objects.filter(user=user)
    for user_playlist_object in user_playlist:
        data = SubmittedPlaylistQuestSerializer(instance=user_playlist_object.quest, context={'request': request}).data
        data['loop'] = user_playlist_object.loop
        data['time_added'] = user_playlist_object.time_added
        data['video'] = ''
        data['tags'] = []
        data['is_user_quest'] = True
        data['is_shared'] = user_playlist_object.quest.is_shared
        data['is_playlist'] = True
        lst.append(data)
    return lst


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def playlist(request):
    # Get the playlist for the authenticated user
    return Response(favourite_quests(request.user, request))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_user_quest_to_playlist(request, quest_id):
    user = request.user
    quest = get_object_or_404(Quest, id=quest_id)
    playlist = Playlist_Object.objects.filter(user=user)
    for playlist_object in playlist:
        if playlist_object.quest == quest:
            return Response({"error": "You have already added this to your playlist."})
    Playlist_Object(user=request.user, quest=quest, time_added=datetime.now(), loop=1).save()
    return Response({"Sucess": "sucessfully added"})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_user_submitted_quest_to_playlist(request, quest_id):
    user = request.user
    quest = get_object_or_404(SubmittedQuest, id=quest_id)
    playlist = User_Playlist_Object.objects.filter(user=user)
    for playlist_object in playlist:
        if playlist_object.quest == quest:
            return Response({"error": "You have already added this to your playlist."})
    User_Playlist_Object(user=request.user, quest=quest, time_added=datetime.now(), loop=1).save()
    return Response({"Success": "successfully added"})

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
            # A one-item list, as this used to return: the App Store build (1.4) shows "Removed from
            # your playlist" only when the response has a length. The current app only checks for errors.
            return Response(["Success: successfully removed"])
    return Response({"error": "Trying to delete a quest not in playlist"})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def journey_playlist(request):
    user = request.user
    journey_playlist = Journey_Playlist_Object.objects.filter(user=user)
    lst = []
    for playlist_object in journey_playlist:
        data = JourneySerializer(instance=playlist_object.journey, context={'request': request}).data
        data['loop'] = playlist_object.loop
        data['time_added'] = playlist_object.time_added
        lst.append(data)
    return Response(lst)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_user_journey_to_playlist(request, journey_id):
    user = request.user
    journey = get_object_or_404(Journey, id=journey_id)
    playlist = Journey_Playlist_Object.objects.filter(user=user)
    for playlist_object in playlist:
        if playlist_object.journey == journey:
            return Response({"error": "You have already added this journey to your playlist."})
    Journey_Playlist_Object(user=user, journey=journey, time_added=datetime.now(), loop=1).save()
    return Response({"success": "Journey added to playlist"})

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_playlist_journey(request, journey_id):
    user = request.user
    journey = get_object_or_404(Journey, id=journey_id)
    playlist = Journey_Playlist_Object.objects.filter(user=user)
    for playlist_object in playlist:
        if playlist_object.journey == journey:
            playlist_object.delete()
            return Response({"success": "Journey removed from playlist"})
    return Response({"error": "Journey not found in playlist"})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_shared_user_quest(request, quest_id):
    user = request.user
    quest = get_object_or_404(SubmittedQuest, id=quest_id)
    if SubmittedQuest.objects.filter(name=quest.name, user_name=user.username).count() > 0:
        return Response({"error": "Quest already in user's submitted quests"})
    try:
        media = quest.media
    except ValueError:
        media = None
    shared_quest = SubmittedQuest(
        name=quest.name,
        description=quest.description,
        journey=quest.journey,
        order=quest.order,
        media=media,
        instructions=quest.instructions,
        explanation=quest.explanation,
        survey_question=quest.survey_question,
        estimated_time=quest.estimated_time,
        difficulty=quest.difficulty,
        approved=False,
        for_main=False,
        email=user.email,
        user_name=user.username,
        numeric_description=quest.numeric_description,
        numeric_unit=quest.numeric_unit,
        is_shared=True,
        created_by=user,
        access=quest.access,
        type=quest.type
    )

    try:
        shared_quest.save()
        return Response({"success": "successfully added"})
    except Exception as e:
        print(f"Error saving shared quest: {str(e)}")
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

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_user_submitted_journey(request, journey_id):
    user = request.user
    journey = get_object_or_404(SubmittedJourney, id=journey_id)
    if journey.user_name == user.username:
        journey.delete()
        return Response({"response": "Sucessfully deleted"})
    return Response({"response": "Unsuccessful. Quest does not belong to user."})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_user_email(request):
    """ Return this user's email.
    """
    try:
        user_email = request.user.email
        return Response({"email": user_email})
    except Exception as e:
        raise Exception("FAILED TO GET EMAIL REASON:" + str(e))
        return Response({"success": "Failure"})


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
    return Response({"response": "User deleted successfully."}, status=200)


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
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except(TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    # Checks that activation token is valid
    if user is not None and default_token_generator.check_token(user, token):
        _delete_user_and_related_data(user)
        return render(request, 'successfully_deleted.html')
    else:
        return render(request, 'expired.html')


"""
Endpoint to send a confirmation email to the user when they request to change their email address.
This email contains a link that the user must click to confirm the change of their email address.
This endpoint will update the pending email field in the UserMeta model.
"""
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def request_email_change(request):
    user = request.user
    new_email = request.data.get('new_email')

    if not new_email:
        return Response({"error": "Please enter a new email address."}, status=400)

    # Check if the new email is already in use
    if User.objects.filter(email=new_email).exists():
        return Response({"error": "This email is already in use."}, status=400)

    # Update the pending email in UserMeta
    user_meta = UserMeta.objects.get(user=user)
    user_meta.pending_email = new_email
    user_meta.save()

    current_site = get_current_site(request)
    token = default_token_generator.make_token(user)
    uidb64 = urlsafe_base64_encode(force_bytes(user.pk))

    send_mail(
        'Confirm Email Change',
        f'''
        Hello {user.username},

        You are receiving this email because you requested to change your Thrive account email. 
        If you requested this, please click the link below to confirm the change. Otherwise, you may safely ignore this email. 
        https://{current_site.domain}/api/auth/confirm-email-change/{uidb64}/{token}/

        Thanks for using our app! 

        The Bellwoods team

        ''',
        '',
        [new_email],
        fail_silently=False,
    )

    return Response({"message": "Confirmation email sent."})

"""
Endpoint to confirm the email change when the user clicks the link in the confirmation email.
This endpoint updates the user's email address to the pending email address stored in UserMeta.
The pending email is then cleared to prevent further changes until the next request.
"""
def confirm_email_change(request, uidb64, token):
    User = get_user_model()
    try:
        uid = force_str(urlsafe_base64_decode(uidb64))
        user = User.objects.get(pk=uid)
    except(TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    # Checks that activation token is valid
    if user is not None and default_token_generator.check_token(user, token):
        user_meta = UserMeta.objects.get(user=user)
        new_email = user_meta.pending_email

        if new_email:
            user.email = new_email
            user.save()
            user_meta.pending_email = ''
            user_meta.save()
            return render(request, 'email_change_success.html')
        else:
            return render(request, 'expired_confirm.html')
    else:
        return render(request, 'expired_confirm.html')

MAX_BIO_LENGTH = 150
"""
Endpoint to create or update the user's bio.
"""
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_user_bio(request):
    bio = request.data.get('bio', '')
    if not isinstance(bio, str):
        return Response({"error": "Bio must be text."}, status=status.HTTP_400_BAD_REQUEST)

    # case of empty bio is not as issue same as deleting a bio so no need to check "  " etc
    bio = bio.rstrip()
    if len(bio) > MAX_BIO_LENGTH:
        return Response({"error": f"Bio must be {MAX_BIO_LENGTH} characters or fewer."},
                        status=status.HTTP_400_BAD_REQUEST)

    meta = UserMeta.objects.filter(user=request.user).first()
    if meta is None:
        return Response({"error": "User profile not found."}, status=status.HTTP_404_NOT_FOUND)

    meta.bio = bio
    meta.save(update_fields=["bio"])
    return Response({"bio": meta.bio}, status=status.HTTP_200_OK)

MAX_PRONOUNS = 4
MAX_PRONOUN_LENGTH = 10
"""
Endpoint to set a user's pronouns as a list of up to 4 short tags, such as he/him/she/her with a 10 char limit
"""
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_user_pronouns(request):
    pronouns = request.data.get('pronouns', [])
    if not isinstance(pronouns, list) or not all(isinstance(p, str) for p in pronouns):
        return Response({"error": "Pronouns must be a list of text."}, status=status.HTTP_400_BAD_REQUEST)

    # no spaces before or after tags, no empty tags, regardless of case remove duplicates keeping order
    cleaned = []
    for pronoun in pronouns:
        pronoun = pronoun.strip()
        if pronoun and pronoun.lower() not in [p.lower() for p in cleaned]:
            cleaned.append(pronoun)

    if len(cleaned) > MAX_PRONOUNS:
        return Response({"error": f"You can add up to {MAX_PRONOUNS} pronouns."},
                        status=status.HTTP_400_BAD_REQUEST)
    if any(len(p) > MAX_PRONOUN_LENGTH for p in cleaned):
        return Response({"error": f"Each pronoun must be {MAX_PRONOUN_LENGTH} characters or fewer."},
                        status=status.HTTP_400_BAD_REQUEST)
    if any("/" in p for p in cleaned):
        return Response({"error": "Pronouns can't contain '/'."}, status=status.HTTP_400_BAD_REQUEST)

    meta = UserMeta.objects.filter(user=request.user).first()
    if meta is None:
        return Response({"error": "User profile not found."}, status=status.HTTP_404_NOT_FOUND)

    meta.pronouns = cleaned
    meta.save(update_fields=["pronouns"])
    return Response({"pronouns": meta.pronouns}, status=status.HTTP_200_OK)

"""
Endpoint to set who can see your level, stats and achievements: "public" (everyone), "buddies" or "only_me"
"""
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_profile_privacy(request):
    visibility = request.data.get('profile_visibility')
    if visibility not in ProfileVisibility.values:
        return Response({"error": "profile_visibility must be public, buddies or only_me."},
                        status=status.HTTP_400_BAD_REQUEST)

    meta = UserMeta.objects.filter(user=request.user).first()
    if meta is None:
        return Response({"error": "User profile not found."}, status=status.HTTP_404_NOT_FOUND)

    meta.profile_visibility = visibility
    meta.save(update_fields=["profile_visibility"])
    return Response({"profile_visibility": meta.profile_visibility}, status=status.HTTP_200_OK)
