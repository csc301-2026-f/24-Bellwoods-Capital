"""
Sign in with Apple.

POST /api/auth/apple/  {"identity_token": "<Apple identity token>", "first_name": "", "last_name": ""}

The iOS app gets an identity token from Apple. This view checks it really came from
Apple for com.bellwoods.HappinessApp, then logs the person into the Thrive account
with that Apple user id (or the same email, the first time) and returns the usual
DRF auth token.

Account rules match Google sign-in: a deliberately disabled account stays disabled,
and an account that was never activated is activated because Apple verified the email.
"""
import base64
import json
import time

import requests
from Crypto.Hash import SHA256
from Crypto.PublicKey import RSA
from Crypto.Signature import pkcs1_15
from django.contrib.auth.models import update_last_login
from django.db import IntegrityError, transaction
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .google_auth import (
    AccountDisabled,
    account_was_used,
    ensure_user_meta,
    make_unique_username,
    profile_is_incomplete,
)
from .models import User

APPLE_KEYS_URL = "https://appleid.apple.com/auth/keys"
APPLE_ISSUER = "https://appleid.apple.com"
# Native Sign in with Apple sets `aud` to the iOS bundle id.
APPLE_AUDIENCE = "com.bellwoods.HappinessApp"
_KEYS_CACHE = {"keys": None, "fetched_at": 0}


class AppleEmailRequired(Exception):
    """Apple only sends the email the first time, and we have no account for this user yet."""


class AppleAccountConflict(Exception):
    """This email is already linked to a different Apple user id."""


def _b64url_decode(data):
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def fetch_apple_public_keys():
    """Apple's current Sign in with Apple public keys, cached for an hour."""
    now = time.time()
    if _KEYS_CACHE["keys"] is not None and now - _KEYS_CACHE["fetched_at"] < 3600:
        return _KEYS_CACHE["keys"]

    try:
        response = requests.get(APPLE_KEYS_URL, timeout=10)
        response.raise_for_status()
        keys = response.json()["keys"]
    except requests.RequestException:
        raise
    except (ValueError, KeyError, TypeError) as error:
        raise requests.RequestException("Apple public keys were unreadable") from error

    if not isinstance(keys, list):
        raise requests.RequestException("Apple public keys were unreadable")
    _KEYS_CACHE["keys"] = keys
    _KEYS_CACHE["fetched_at"] = now
    return keys


def verify_apple_identity_token(identity_token, keys=None):
    """
    Check the token's signature, expiry, issuer and audience with Apple's public keys.
    Returns the token's claims, or raises ValueError if the token is not valid.
    `keys` is optional so tests can pass a fake key set without calling Apple.
    """
    try:
        header_b64, payload_b64, signature_b64 = identity_token.split(".")
        header = json.loads(_b64url_decode(header_b64))
        payload = json.loads(_b64url_decode(payload_b64))
    except (AttributeError, ValueError, TypeError, json.JSONDecodeError):
        raise ValueError("Malformed identity token")

    if header.get("alg") != "RS256":
        raise ValueError("Unexpected token algorithm")

    apple_keys = keys if keys is not None else fetch_apple_public_keys()
    jwk = next((key for key in apple_keys if key.get("kid") == header.get("kid")), None)
    if jwk is None or jwk.get("kty") not in (None, "RSA"):
        raise ValueError("No matching Apple public key")

    try:
        modulus = int.from_bytes(_b64url_decode(jwk["n"]), "big")
        exponent = int.from_bytes(_b64url_decode(jwk["e"]), "big")
        public_key = RSA.construct((modulus, exponent))
        digest = SHA256.new(f"{header_b64}.{payload_b64}".encode("ascii"))
        pkcs1_15.new(public_key).verify(digest, _b64url_decode(signature_b64))
    except (ValueError, TypeError, KeyError):
        raise ValueError("Invalid token signature")

    if payload.get("iss") != APPLE_ISSUER:
        raise ValueError("Invalid token issuer")
    audience = payload.get("aud")
    if isinstance(audience, list):
        audience_ok = APPLE_AUDIENCE in audience
    else:
        audience_ok = audience == APPLE_AUDIENCE
    if not audience_ok:
        raise ValueError("Invalid token audience")
    try:
        expires_at = int(payload.get("exp"))
    except (TypeError, ValueError):
        raise ValueError("Token has expired")
    if expires_at < time.time():
        raise ValueError("Token has expired")
    if not payload.get("sub"):
        raise ValueError("Token is missing a subject")
    return payload


def email_is_verified(claims):
    """Apple sends email_verified as either True or the string "true"."""
    verified = claims.get("email_verified", True)
    if isinstance(verified, str):
        return verified.lower() == "true"
    return verified is True


def find_or_create_apple_user(sub, email, name_claims):
    """
    Returns (user, created). Raises AccountDisabled, AppleEmailRequired,
    AppleAccountConflict, or IntegrityError (another request won the race).
    """
    with transaction.atomic():
        user = User.objects.select_for_update().filter(apple_user_id=sub).first()
        created = False

        if user is None and email:
            user = User.objects.select_for_update().filter(email__iexact=email).first()
            if user is not None and user.apple_user_id and user.apple_user_id != sub:
                raise AppleAccountConflict()

        if user is None:
            if not email:
                raise AppleEmailRequired()
            user = User.objects.create_user(
                username=make_unique_username(email),
                email=email,
                apple_user_id=sub,
            )
            user.set_unusable_password()
            user.is_active = True
            user.save()
            created = True
        else:
            if not user.is_active:
                if account_was_used(user):
                    raise AccountDisabled()
                # Never activated, so nobody proved they own this email. Apple just did.
                user.set_unusable_password()
                user.is_active = True
            if not user.apple_user_id:
                user.apple_user_id = sub
            user.save()

        ensure_user_meta(user, name_claims)
    return user, created


@api_view(["POST"])
@permission_classes([])
def apple_sign_in(request):
    token = request.data.get("identity_token")
    if not token or not isinstance(token, str):
        return Response({"response": "Missing Apple identity token."}, status=400)

    try:
        claims = verify_apple_identity_token(token)
    except ValueError:
        return Response({"response": "Invalid Apple sign-in. Please try again."}, status=401)
    except requests.RequestException:
        return Response(
            {"response": "Couldn't reach Apple to check your sign-in. Please try again."},
            status=503,
        )

    email = (claims.get("email") or "").strip()
    if email and not email_is_verified(claims):
        return Response({"response": "Your Apple account's email is not verified."}, status=401)
    if len(email) > 100:
        return Response({"response": "Apple email is too long for an account."}, status=400)

    name_claims = {
        "given_name": (request.data.get("first_name") or "").strip() if isinstance(request.data.get("first_name"), str) else "",
        "family_name": (request.data.get("last_name") or "").strip() if isinstance(request.data.get("last_name"), str) else "",
    }

    try:
        try:
            user, created = find_or_create_apple_user(claims["sub"], email, name_claims)
        except IntegrityError:
            user, created = find_or_create_apple_user(claims["sub"], email, name_claims)
    except AccountDisabled:
        return Response({"response": "This account has been disabled."}, status=403)
    except AppleEmailRequired:
        return Response({"response": "Apple did not share an email for this account."}, status=400)
    except AppleAccountConflict:
        return Response(
            {"response": "This email is already linked to a different Apple account."},
            status=409,
        )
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
