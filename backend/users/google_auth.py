"""
Sign in with Google.

POST /api/auth/social-login/  {"provider": "google", "id_token": "<Google ID token>"}

The app gets an ID token from Google; this view checks it really came from Google
for our app, then logs the person into the Thrive account with that email
(creating one if needed) and returns the usual DRF auth token.

Kept separate from the username/password login so a problem here can't affect it:
every failure returns a JSON error, never a crash.
"""
import os
import re

from django.contrib.auth.models import update_last_login
from django.db import IntegrityError, transaction
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import User, UserMeta

GOOGLE_ISSUERS = ("accounts.google.com", "https://accounts.google.com")


def get_google_client_id():
    """The web client ID from Google Cloud. Empty means Google sign-in is turned off."""
    return os.environ.get("GOOGLE_WEB_CLIENT_ID", "").strip()


def verify_google_id_token(token, client_id):
    """
    Check the token's signature, expiry and audience with Google's public keys.
    Returns the token's claims, or raises ValueError if the token is not valid.
    Wrapped in a function so tests can replace it without calling Google.
    """
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    return id_token.verify_oauth2_token(token, google_requests.Request(), client_id)


def make_unique_username(email):
    """Build a username from the email's local part, adding a number if it's taken."""
    base = re.sub(r"[^A-Za-z0-9_]", "", email.split("@")[0])[:30] or "user"
    username = base
    suffix = 1
    while User.objects.filter(username__iexact=username).exists():
        suffix += 1
        username = f"{base}{suffix}"
    return username


def is_google_transport_error(error):
    """True if google-auth failed to reach Google (e.g. to download its public keys)."""
    try:
        from google.auth.exceptions import TransportError
    except ImportError:
        return False
    return isinstance(error, TransportError)


def is_google_auth_error(error):
    """True for google-auth's own errors about a bad token (other than transport errors)."""
    try:
        from google.auth.exceptions import GoogleAuthError
    except ImportError:
        return False
    return isinstance(error, GoogleAuthError)


class AccountDisabled(Exception):
    """The matching account was turned off on purpose, so Google sign-in must not revive it."""


def account_was_used(user):
    """
    Whether an inactive account has ever been used. Accounts created by sign-up start
    inactive until the email link is clicked; those were never used. An inactive account
    that has logged in or has quest history was disabled on purpose (e.g. in the admin).
    """
    if user.last_login is not None:
        return True
    from questdata.models import QuestFeedback

    if QuestFeedback.objects.filter(user=user).exists():
        return True
    meta = UserMeta.objects.filter(user=user).first()
    return bool(meta and meta.num_quests_completed)


def ensure_user_meta(user, claims):
    """Older accounts may lack a UserMeta row, which the app loads right after login."""
    if not UserMeta.objects.filter(user=user).exists():
        UserMeta.objects.create(
            user=user,
            firstname=claims.get("given_name") or "",
            lastname=claims.get("family_name") or "",
            age=0,
            sex="",
        )


def find_or_create_google_user(email, claims):
    """
    Returns (user, created) for a verified Google email. Raises AccountDisabled for a
    deliberately disabled account, and lets IntegrityError through if another request
    created the same account at the same moment.
    """
    with transaction.atomic():
        user = User.objects.select_for_update().filter(email__iexact=email).first()
        created = False

        if user is None:
            # New person: create an active account with no password (they sign in with Google).
            user = User.objects.create_user(username=make_unique_username(email), email=email)
            user.set_unusable_password()
            user.is_active = True
            user.save()
            created = True
        elif not user.is_active:
            if account_was_used(user):
                raise AccountDisabled()
            # Never activated, so nobody proved they own this email. Google just did:
            # activate it and wipe any password someone else may have set.
            user.set_unusable_password()
            user.is_active = True
            user.save()

        ensure_user_meta(user, claims)
    return user, created


def profile_is_incomplete(user):
    """Google doesn't give age or sex, so new Google users may still need to add them."""
    meta = UserMeta.objects.filter(user=user).first()
    return meta is None or meta.age is None or meta.age <= 0 or not meta.sex


@api_view(["POST"])
@permission_classes([])
def social_login(request):
    if request.data.get("provider", "google") != "google":
        return Response({"response": "Unsupported sign-in provider."}, status=400)

    token = request.data.get("id_token")
    if not token or not isinstance(token, str):
        return Response({"response": "Missing Google ID token."}, status=400)

    client_id = get_google_client_id()
    if not client_id:
        return Response({"response": "Google sign-in is not configured."}, status=503)

    try:
        claims = verify_google_id_token(token, client_id)
    except ImportError:
        return Response({"response": "Google sign-in is not configured."}, status=503)
    except ValueError:
        return Response({"response": "Invalid Google sign-in. Please try again."}, status=401)
    except Exception as error:
        if is_google_transport_error(error):
            return Response(
                {"response": "Couldn't reach Google to check your sign-in. Please try again."},
                status=503,
            )
        if is_google_auth_error(error):
            return Response({"response": "Invalid Google sign-in. Please try again."}, status=401)
        raise

    if claims.get("iss") not in GOOGLE_ISSUERS:
        return Response({"response": "Invalid Google sign-in. Please try again."}, status=401)

    email = (claims.get("email") or "").strip()
    if not email or claims.get("email_verified") is not True:
        return Response({"response": "Your Google account's email is not verified."}, status=401)

    try:
        try:
            user, created = find_or_create_google_user(email, claims)
        except IntegrityError:
            # Another request created this account (or took the username) at the same
            # moment. Try once more: it should now find the existing account.
            user, created = find_or_create_google_user(email, claims)
    except AccountDisabled:
        return Response({"response": "This account has been disabled."}, status=403)
    except IntegrityError:
        return Response(
            {"response": "This account is being set up. Please try again in a moment."},
            status=409,
        )

    update_last_login(None, user)
    auth_token, _ = Token.objects.get_or_create(user=user)
    return Response({
        "token": auth_token.key,
        "username": user.username,
        "needs_profile": profile_is_incomplete(user),
        "created": created,
    })
