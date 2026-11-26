import json
import logging
import re
from datetime import datetime
from random import sample

# Django imports
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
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
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.authtoken.views import ObtainAuthToken
from taggit.managers import TaggableManager
from taggit.models import Tag
import pytz

# App-specific imports
from journeys.serializers import *
from notifications.expo import send_push_to_user
from questdata.models import *
# from journeys.serializers import JourneySerializer
from users.serializers import UserMetaSerializer
from .tokens import account_activation_token

User = get_user_model()
logger = logging.getLogger(__name__)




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
    except ValidationError:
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
    except ValidationError:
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


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def search_buddy_candidates(request):
    """Return stable, paginated user matches with their relationship to the caller."""
    query = request.query_params.get("q", "").strip()
    try:
        page = max(1, int(request.query_params.get("page", 1)))
        page_size = min(25, max(1, int(request.query_params.get("page_size", 5))))
    except (TypeError, ValueError):
        return Response({"error": "Invalid page."}, status=400)
    if not query:
        return Response({"results": [], "next_page": None})

    viewer = request.user
    buddies = set(viewer.buddy.values_list("pk", flat=True))
    incoming = set(Buddy_Request.objects.filter(to_user=viewer).values_list("from_user_id", flat=True))
    outgoing = set(Buddy_Request.objects.filter(from_user=viewer).values_list("to_user_id", flat=True))
    users = User.objects.select_related("usermeta").filter(
        Q(username__icontains=query) |
        Q(usermeta__firstname__icontains=query) |
        Q(usermeta__lastname__icontains=query) |
        (Q(usermeta__firstname__icontains=query.split()[0], usermeta__lastname__icontains=" ".join(query.split()[1:]))
         if len(query.split()) > 1 else Q()) |
        (Q(usermeta__firstname__icontains=" ".join(query.split()[:-1]), usermeta__lastname__icontains=query.split()[-1])
         if len(query.split()) > 1 else Q())
    ).exclude(pk=viewer.pk).exclude(pk__in=buddies).order_by("username", "pk").distinct()

    offset = (page - 1) * page_size
    candidates = list(users[offset:offset + page_size + 1])
    has_more = len(candidates) > page_size
    results = []
    for user in candidates[:page_size]:
        meta = getattr(user, "usermeta", None)
        picture = meta.profile_picture.url if meta and meta.profile_picture else None
        if user.pk in incoming:
            relationship = "incoming"
        elif user.pk in outgoing:
            relationship = "outgoing"
        else:
            relationship = "none"
        results.append({
            "username": user.username,
            "name": " ".join(filter(None, [meta.firstname, meta.lastname])) if meta else user.get_full_name(),
            "profile_picture": picture,
            "relationship": relationship,
        })
    return Response({"results": results, "next_page": page + 1 if has_more else None})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def match_buddy_contacts(request):
    """Match normalized device numbers in one query and return only registered accounts."""
    numbers = request.data.get("phone_numbers", [])
    if not isinstance(numbers, list) or len(numbers) > 1000:
        return Response({"error": "Invalid phone numbers."}, status=400)
    normalized = {"".join(char for char in str(number) if char.isdigit()) for number in numbers}
    normalized.discard("")
    accounts = UserMeta.objects.select_related("user").filter(phone_number__in=normalized).exclude(user=request.user)
    user_ids = [meta.user_id for meta in accounts]
    buddies = set(request.user.buddy.filter(pk__in=user_ids).values_list("pk", flat=True))
    incoming = set(Buddy_Request.objects.filter(to_user=request.user, from_user_id__in=user_ids).values_list("from_user_id", flat=True))
    outgoing = set(Buddy_Request.objects.filter(from_user=request.user, to_user_id__in=user_ids).values_list("to_user_id", flat=True))
    results = []
    for meta in accounts.order_by("user__username"):
        user = meta.user
        picture = meta.profile_picture.url if meta.profile_picture else None
        relationship = "buddies" if user.pk in buddies else "incoming" if user.pk in incoming else "outgoing" if user.pk in outgoing else "none"
        if relationship != "buddies":
            results.append({"username": user.username, "name": " ".join(filter(None, [meta.firstname, meta.lastname])),
                            "profile_picture": picture, "relationship": relationship})
    return Response({"results": results})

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


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_buddy_request(request):
    target_username = request.data.get("to")
    if not target_username:
        return Response({"response": "Invalid request", "code": "invalid_request"}, status=400)

    # The authenticated account is the sender. Do not accept a sender name from the app,
    # because a caller could change that value and create a request as another user.
    sender = request.user
    recipient = User.objects.filter(username=target_username).first()
    if recipient is None:
        return Response({"response": "No such user", "code": "no_such_user"}, status=404)
    if recipient == sender:
        return Response({"response": "Same User", "code": "same_user"}, status=400)
    if sender.buddy.filter(pk=recipient.pk).exists():
        return Response({"response": "Already buddy!", "code": "already_buddies"})
    if Buddy_Request.objects.filter(from_user=sender, to_user=recipient).exists():
        return Response({"response": "Buddy request already sent!", "code": "already_pending"})

    reverse_request = Buddy_Request.objects.filter(from_user=recipient, to_user=sender).first()
    if reverse_request:
        sender.buddy.add(recipient)
        recipient.buddy.add(sender)
        reverse_request.delete()
        return Response({"response": "Buddies!", "code": "now_buddies"})

    Buddy_Request.objects.create(from_user=sender, to_user=recipient)
    # Save the buddy request before sending a push. Push delivery is only an alert, so a
    # notification service error must not make a saved request look like it was not sent.
    try:
        send_push_to_user(recipient, None, "You got a buddy request from " + sender.username + "!")
    except Exception:
        logger.exception("Could not send buddy request notification")
    return Response({"response": "Buddy request sent!", "code": "sent"})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_buddy_request(request):
    sender = User.objects.filter(username=request.data.get("from")).first()
    # The signed-in user is the recipient, so another account cannot accept this request
    # by changing the recipient name in the app's request body.
    recipient = request.user
    if sender is None:
        return Response({"response": "No such user", "code": "no_such_user"}, status=404)
    buddy_request = Buddy_Request.objects.filter(from_user=sender, to_user=recipient).first()
    if buddy_request is None:
        if recipient.buddy.filter(pk=sender.pk).exists():
            return Response({"response": "Already buddy!", "code": "already_buddies"})
        return Response({"response": "Request no longer available", "code": "request_not_found"}, status=404)
    recipient.buddy.add(sender)
    sender.buddy.add(recipient)
    buddy_request.delete()
    Buddy_Request.objects.filter(from_user=recipient, to_user=sender).delete()
    return Response({"response": "Buddy Request Accepted!", "code": "accepted"})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def reject_buddy_request(request):
    sender = User.objects.filter(username=request.data.get("from")).first()
    # Limit deletion to requests addressed to the signed-in user. This both checks that the
    # user is allowed to decline the request and handles a request that was already removed.
    if sender is None:
        return Response({"response": "No such user", "code": "no_such_user"}, status=404)
    deleted, _ = Buddy_Request.objects.filter(from_user=sender, to_user=request.user).delete()
    if not deleted:
        return Response({"response": "Request no longer available", "code": "request_not_found"}, status=404)
    return Response({"response": "Buddy Request Rejected!", "code": "rejected"})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def fetch_buddy_request(request):
    # Build the inbox from the signed-in account instead of trusting a requested username,
    # so users cannot read another person's incoming buddy requests.
    buddy_requests = Buddy_Request.objects.filter(to_user=request.user).select_related("from_user")
    return Response({"requests": [buddy_request.from_user.username for buddy_request in buddy_requests]})

from django.utils.timezone import now
# The fetch time complexity of the functions below was improved with assistance from ChatGPT
@api_view(['POST'])
@permission_classes([])
def fetch_buddy(request):
    username = request.data.get("user")
    if not username:
        return Response({"requests": []})
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        return Response({"requests": []})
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
        buddies.append({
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
        })
    return Response({"requests": buddies})


@api_view(['POST'])
@permission_classes([])
def fetch_buddy_by_username(request):
    main_username = request.data.get("username")
    buddy_username = request.data.get("buddy_username")
    if not main_username or not buddy_username:
        return Response({"is_buddy": False})
    main_user = User.objects.filter(username=main_username).first()
    if not main_user:
        return Response({"is_buddy": False})
    is_buddy = main_user.buddy.filter(username=buddy_username).exists()
    return Response({"is_buddy": is_buddy})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def fetch_buddy_relationship(request):
    """Return the signed-in user's relationship state with a profile."""
    buddy_username = request.data.get("buddy_username")
    buddy = User.objects.filter(username=buddy_username).first()
    if buddy is None or buddy == request.user:
        return Response({"status": "none"})
    if request.user.buddy.filter(pk=buddy.pk).exists():
        return Response({"status": "buddies"})
    if Buddy_Request.objects.filter(from_user=buddy, to_user=request.user).exists():
        return Response({"status": "incoming"})
    if Buddy_Request.objects.filter(from_user=request.user, to_user=buddy).exists():
        return Response({"status": "outgoing"})
    return Response({"status": "none"})


@api_view(['POST'])
@permission_classes([])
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
                phone_number = getattr(meta, "phone_number", None)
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
                phone_number = None

            all_users.append({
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
                "phone_number": phone_number,
            })
        
        return Response({"users": all_users})
    except Exception as e:
        print("fetch_all_users error:", str(e))
        return Response({"users": [], "error": str(e)}, status=500)


def allowed_to_access_full_profile(viewer, owner, meta):
    """Helper for fetch_user_by_username to check if a profile is viewable
    based on its privacy settings and friends list
    """
    if meta is None or not meta.is_private:
        return True
    if not viewer.is_authenticated:
        return False
    return viewer == owner or owner.buddy.filter(pk=viewer.pk).exists()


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
                "is_private": True,
                "pronouns": pronouns,
                "bio": bio,
            }})
        user_data = {
            "username": user.username,
            "firstname": firstname,
            "lastname": lastname,
            "profile_picture": profile_picture,
            "is_private": bool(meta and meta.is_private),
            "level": level,
            "xp_carryover": xp_carryover,
            "level_xp_requirement": level_xp_requirement,
            "pronouns": pronouns,
            "bio": bio,
        }
        return Response({"user": user_data})
    except Exception as e:
        print("fetch_user_by_username error:", str(e))
        return Response({"user": None, "error": str(e)}, status=500)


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
    return Response(lst)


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
            return Response({"Success": "successfully removed"})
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
Endpoint to make a profile private or public that is viewable to friend only or public open to all
"""
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_profile_privacy(request):
    is_private = request.data.get('is_private')
    if not isinstance(is_private, bool):
        return Response({"error": "is_private must be bool."}, status=status.HTTP_400_BAD_REQUEST)

    meta = UserMeta.objects.filter(user=request.user).first()
    if meta is None:
        return Response({"error": "User profile not found."}, status=status.HTTP_404_NOT_FOUND)

    meta.is_private = is_private
    meta.save(update_fields=["is_private"])
    return Response({"is_private": meta.is_private}, status=status.HTTP_200_OK)

