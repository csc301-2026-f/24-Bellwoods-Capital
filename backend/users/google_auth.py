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

from django.db import transaction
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

    if claims.get("iss") not in GOOGLE_ISSUERS:
        return Response({"response": "Invalid Google sign-in. Please try again."}, status=401)

    email = (claims.get("email") or "").strip()
    if not email or claims.get("email_verified") is not True:
        return Response({"response": "Your Google account's email is not verified."}, status=401)

    with transaction.atomic():
        user = User.objects.select_for_update().filter(email__iexact=email).first()
        created = False

        if user is None:
            # New person: create an active account with no password (they sign in with Google).
            user = User.objects.create_user(username=make_unique_username(email), email=email)
            user.set_unusable_password()
            user.is_active = True
            user.save()
            UserMeta.objects.create(
                user=user,
                firstname=claims.get("given_name") or "",
                lastname=claims.get("family_name") or "",
                age=0,
                sex="",
            )
            created = True
        elif not user.is_active:
            # The account was never activated, so nobody proved they own this email.
            # Google just did: activate it and wipe any password someone else may have set.
            user.set_unusable_password()
            user.is_active = True
            user.save()

        if not UserMeta.objects.filter(user=user).exists():
            # Older accounts may lack a UserMeta row, which the app loads right after login.
            UserMeta.objects.create(
                user=user,
                firstname=claims.get("given_name") or "",
                lastname=claims.get("family_name") or "",
                age=0,
                sex="",
            )

    auth_token, _ = Token.objects.get_or_create(user=user)
    return Response({
        "token": auth_token.key,
        "username": user.username,
        "needs_profile": profile_is_incomplete(user),
        "created": created,
    })
