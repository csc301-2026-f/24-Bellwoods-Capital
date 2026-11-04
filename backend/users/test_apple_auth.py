import base64
import json
import time
from unittest import mock

import requests

from Crypto.Hash import SHA256
from Crypto.PublicKey import RSA
from Crypto.Signature import pkcs1_15
from django.db import IntegrityError
from django.test import TestCase
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from questdata.models import QuestFeedback
from users.apple_auth import APPLE_AUDIENCE, APPLE_ISSUER
from users.models import User, UserMeta

URL = "/api/auth/apple/"
KID = "test-key"


def _b64url(raw):
    if isinstance(raw, str):
        raw = raw.encode("utf-8")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _public_jwk(key, kid=KID):
    modulus = key.n.to_bytes((key.n.bit_length() + 7) // 8, "big")
    exponent = key.e.to_bytes((key.e.bit_length() + 7) // 8, "big")
    return {"kty": "RSA", "kid": kid, "use": "sig", "alg": "RS256", "n": _b64url(modulus), "e": _b64url(exponent)}


def fake_apple_token(key, payload, kid=KID):
    """A real RS256 JWT, signed by `key` instead of Apple."""
    header = {"alg": "RS256", "kid": kid}
    header_b64 = _b64url(json.dumps(header, separators=(",", ":")))
    payload_b64 = _b64url(json.dumps(payload, separators=(",", ":")))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = pkcs1_15.new(key).sign(SHA256.new(signing_input))
    return f"{header_b64}.{payload_b64}.{_b64url(signature)}"


def apple_claims(email="new.person@privaterelay.appleid.com", verified=True, **extra):
    now = int(time.time())
    claims = {
        "iss": APPLE_ISSUER,
        "aud": APPLE_AUDIENCE,
        "exp": now + 600,
        "iat": now,
        "sub": "001234.apple-user",
        "email": email,
        "email_verified": verified,
    }
    claims.update(extra)
    return {key: value for key, value in claims.items() if value is not None}


class AppleSignInTests(TestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.key = RSA.generate(2048)
        cls.other_key = RSA.generate(2048)

    def setUp(self):
        self.client = APIClient()
        self.keys_patch = mock.patch(
            "users.apple_auth.fetch_apple_public_keys",
            return_value=[_public_jwk(self.key)],
        )
        self.keys_patch.start()
        self.addCleanup(self.keys_patch.stop)

    def post_token(self, payload, first_name="New", last_name="Person", key=None, kid=KID):
        token = fake_apple_token(key or self.key, payload, kid)
        return self.client.post(URL, {
            "identity_token": token,
            "first_name": first_name,
            "last_name": last_name,
        }, format="json")

    def test_new_apple_user_gets_an_active_account_and_token(self):
        response = self.post_token(apple_claims())

        self.assertEqual(response.status_code, 200)
        user = User.objects.get(email="new.person@privaterelay.appleid.com")
        self.assertEqual(user.apple_user_id, "001234.apple-user")
        self.assertTrue(user.is_active)
        self.assertFalse(user.has_usable_password())
        self.assertEqual(response.data["username"], user.username)
        self.assertEqual(response.data["token"], Token.objects.get(user=user).key)
        self.assertTrue(response.data["created"])
        self.assertTrue(response.data["needs_profile"])
        meta = UserMeta.objects.get(user=user)
        self.assertEqual((meta.firstname, meta.lastname), ("New", "Person"))
        self.assertIsNotNone(user.last_login)

    def test_second_sign_in_without_email_finds_the_same_account(self):
        first = self.post_token(apple_claims())
        second = self.post_token(apple_claims(email=None), first_name="", last_name="")

        self.assertEqual(second.status_code, 200)
        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(first.data["username"], second.data["username"])
        self.assertEqual(first.data["token"], second.data["token"])
        self.assertTrue(first.data["created"])
        self.assertFalse(second.data["created"])

    def test_existing_active_account_is_linked_by_email_ignoring_case(self):
        user = User.objects.create_user(username="sai", email="Sai@Gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="Sai", lastname="P", age=21, sex="M")

        response = self.post_token(apple_claims(email="sai@gmail.com"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "sai")
        self.assertFalse(response.data["created"])
        self.assertFalse(response.data["needs_profile"])
        user.refresh_from_db()
        self.assertEqual(user.apple_user_id, "001234.apple-user")
        self.assertTrue(user.check_password("pw12345!"))

    def test_unactivated_account_is_activated_and_its_password_wiped(self):
        user = User.objects.create_user(username="squatter", email="victim@gmail.com", password="known-pw")
        user.is_active = False
        user.save()
        UserMeta.objects.create(user=user, firstname="X", lastname="Y", age=30, sex="F")

        response = self.post_token(apple_claims(email="victim@gmail.com"))

        self.assertEqual(response.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.is_active)
        self.assertFalse(user.has_usable_password())
        self.assertEqual(user.apple_user_id, "001234.apple-user")

    def test_existing_user_keeps_their_profile_details(self):
        user = User.objects.create_user(username="keeper", email="keeper@gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="Kept", lastname="Name", age=25, sex="F")

        response = self.post_token(
            apple_claims(email="keeper@gmail.com"),
            first_name="Other",
            last_name="Person",
        )

        self.assertEqual(response.status_code, 200)
        meta = UserMeta.objects.get(user=user)
        self.assertEqual((meta.firstname, meta.lastname, meta.age, meta.sex), ("Kept", "Name", 25, "F"))

    def test_password_login_still_works_after_apple_linking(self):
        user = User.objects.create_user(username="both", email="both@gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="B", lastname="O", age=22, sex="M")

        self.post_token(apple_claims(email="both@gmail.com"))
        response = self.client.post("/api/auth/login/", {"username": "both", "password": "pw12345!"}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertIn("token", response.data)

    def test_username_is_made_unique(self):
        User.objects.create_user(username="new.person", email="other@example.com", password="pw")
        User.objects.create_user(username="newperson", email="other2@example.com", password="pw")

        response = self.post_token(apple_claims())

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "newperson2")

    def test_missing_user_meta_is_created_for_existing_account(self):
        User.objects.create_user(username="old", email="old@gmail.com", password="pw")

        response = self.post_token(apple_claims(email="old@gmail.com"), first_name="Old", last_name="Name")

        self.assertEqual(response.status_code, 200)
        meta = UserMeta.objects.get(user__username="old")
        self.assertEqual((meta.firstname, meta.lastname), ("Old", "Name"))
        self.assertTrue(response.data["needs_profile"])

    def test_bad_signature_is_rejected(self):
        response = self.post_token(apple_claims(), key=self.other_key)
        self.assertEqual(response.status_code, 401)
        self.assertFalse(User.objects.exists())

    def test_expired_token_is_rejected(self):
        response = self.post_token(apple_claims(exp=int(time.time()) - 60))
        self.assertEqual(response.status_code, 401)
        self.assertFalse(User.objects.exists())

    def test_wrong_audience_is_rejected(self):
        response = self.post_token(apple_claims(aud="com.example.other"))
        self.assertEqual(response.status_code, 401)

    def test_wrong_issuer_is_rejected(self):
        response = self.post_token(apple_claims(iss="https://evil.example.com"))
        self.assertEqual(response.status_code, 401)

    def test_unverified_email_is_rejected(self):
        response = self.post_token(apple_claims(verified=False))
        self.assertEqual(response.status_code, 401)
        self.assertFalse(User.objects.exists())

    def test_string_true_email_verified_is_accepted(self):
        response = self.post_token(apple_claims(verified="true"))
        self.assertEqual(response.status_code, 200)

    def test_first_sign_in_without_email_is_rejected(self):
        response = self.post_token(apple_claims(email=None))
        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_disabled_account_that_was_used_is_not_revived(self):
        user = User.objects.create_user(username="banned", email="banned@gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="B", lastname="N", age=30, sex="M")
        user.last_login = timezone.now()
        user.is_active = False
        user.save()

        response = self.post_token(apple_claims(email="banned@gmail.com"))

        self.assertEqual(response.status_code, 403)
        user.refresh_from_db()
        self.assertFalse(user.is_active)
        self.assertTrue(user.check_password("pw12345!"))
        self.assertIsNone(user.apple_user_id)

    def test_disabled_account_with_quest_history_is_not_revived(self):
        from journeys.models import Quest
        user = User.objects.create_user(username="used", email="used@gmail.com", password="pw12345!")
        user.is_active = False
        user.save()
        quest = Quest.objects.create(name="Q", description="d")
        QuestFeedback.objects.create(user=user, quest=quest, answer="", quest_rating=5, feeling_rating=5)

        response = self.post_token(apple_claims(email="used@gmail.com"))

        self.assertEqual(response.status_code, 403)
        user.refresh_from_db()
        self.assertFalse(user.is_active)
        self.assertTrue(user.has_usable_password())

    def test_returns_503_when_apple_cannot_be_reached(self):
        with mock.patch("users.apple_auth.fetch_apple_public_keys",
                        side_effect=requests.ConnectionError("network down")):
            response = self.post_token(apple_claims())
        self.assertEqual(response.status_code, 503)
        self.assertIn("reach Apple", response.data["response"])

    def test_email_already_linked_to_another_apple_id_is_rejected(self):
        user = User.objects.create_user(username="taken", email="taken@gmail.com", password="pw")
        user.apple_user_id = "different-apple-user"
        user.save()

        response = self.post_token(apple_claims(email="taken@gmail.com"))

        self.assertEqual(response.status_code, 409)
        user.refresh_from_db()
        self.assertEqual(user.apple_user_id, "different-apple-user")

    def test_simultaneous_sign_up_retries_and_logs_into_the_new_account(self):
        from users.apple_auth import find_or_create_apple_user as real
        calls = {"n": 0}

        def flaky(sub, email, name_claims):
            calls["n"] += 1
            if calls["n"] == 1:
                other = User.objects.create_user(
                    username="race", email="race@gmail.com", apple_user_id=sub,
                )
                UserMeta.objects.create(user=other, firstname="", lastname="", age=0, sex="")
                raise IntegrityError("duplicate key")
            return real(sub, email, name_claims)

        with mock.patch("users.apple_auth.find_or_create_apple_user", side_effect=flaky):
            response = self.post_token(apple_claims(email="race@gmail.com", sub="race-sub"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "race")
        self.assertEqual(User.objects.filter(email__iexact="race@gmail.com").count(), 1)

    def test_repeated_integrity_errors_return_409(self):
        with mock.patch("users.apple_auth.find_or_create_apple_user", side_effect=IntegrityError("duplicate key")):
            response = self.post_token(apple_claims())
        self.assertEqual(response.status_code, 409)

    def test_missing_token_is_a_bad_request(self):
        response = self.client.post(URL, {}, format="json")
        self.assertEqual(response.status_code, 400)
