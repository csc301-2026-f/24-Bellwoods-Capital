import os
from unittest import mock

from django.test import TestCase
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from users.models import User, UserMeta

URL = "/api/auth/social-login/"
CLIENT_ID = "test-client.apps.googleusercontent.com"


def google_claims(email="new.person@gmail.com", verified=True, **extra):
    claims = {
        "iss": "https://accounts.google.com",
        "aud": CLIENT_ID,
        "email": email,
        "email_verified": verified,
        "given_name": "New",
        "family_name": "Person",
    }
    claims.update(extra)
    return claims


@mock.patch.dict(os.environ, {"GOOGLE_WEB_CLIENT_ID": CLIENT_ID})
class GoogleSocialLoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def post(self, data):
        return self.client.post(URL, data, format="json")

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_new_google_user_gets_an_active_account_and_token(self, verify):
        verify.return_value = google_claims()

        response = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(response.status_code, 200)
        user = User.objects.get(email="new.person@gmail.com")
        self.assertTrue(user.is_active)
        self.assertFalse(user.has_usable_password())
        self.assertEqual(response.data["username"], user.username)
        self.assertEqual(response.data["token"], Token.objects.get(user=user).key)
        self.assertTrue(response.data["created"])
        self.assertTrue(response.data["needs_profile"])
        meta = UserMeta.objects.get(user=user)
        self.assertEqual((meta.firstname, meta.lastname), ("New", "Person"))
        verify.assert_called_once_with("good-token", CLIENT_ID)

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_existing_active_account_is_linked_by_email_ignoring_case(self, verify):
        user = User.objects.create_user(username="sai", email="Sai@Gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="Sai", lastname="P", age=21, sex="M")
        verify.return_value = google_claims(email="sai@gmail.com")

        response = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "sai")
        self.assertFalse(response.data["created"])
        self.assertFalse(response.data["needs_profile"])
        self.assertEqual(User.objects.filter(email__iexact="sai@gmail.com").count(), 1)
        user.refresh_from_db()
        self.assertTrue(user.check_password("pw12345!"))

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_unactivated_account_is_activated_and_its_password_wiped(self, verify):
        user = User.objects.create_user(username="squatter", email="victim@gmail.com", password="known-pw")
        user.is_active = False
        user.save()
        UserMeta.objects.create(user=user, firstname="X", lastname="Y", age=30, sex="F")
        verify.return_value = google_claims(email="victim@gmail.com")

        response = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(response.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.is_active)
        self.assertFalse(user.has_usable_password())

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_signing_in_again_returns_the_same_account(self, verify):
        verify.return_value = google_claims()

        first = self.post({"provider": "google", "id_token": "good-token"})
        second = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(first.status_code, 200)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.data["username"], second.data["username"])
        self.assertEqual(first.data["token"], second.data["token"])
        self.assertTrue(first.data["created"])
        self.assertFalse(second.data["created"])
        self.assertEqual(User.objects.filter(email__iexact="new.person@gmail.com").count(), 1)

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_existing_user_keeps_their_profile_details(self, verify):
        user = User.objects.create_user(username="keeper", email="keeper@gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="Kept", lastname="Name", age=25, sex="F")
        verify.return_value = google_claims(email="keeper@gmail.com", given_name="Other", family_name="Person")

        response = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(response.status_code, 200)
        meta = UserMeta.objects.get(user=user)
        self.assertEqual((meta.firstname, meta.lastname, meta.age, meta.sex), ("Kept", "Name", 25, "F"))

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_password_login_still_works_after_google_linking(self, verify):
        user = User.objects.create_user(username="both", email="both@gmail.com", password="pw12345!")
        UserMeta.objects.create(user=user, firstname="B", lastname="O", age=22, sex="M")
        verify.return_value = google_claims(email="both@gmail.com")

        self.post({"provider": "google", "id_token": "good-token"})
        response = self.client.post("/api/auth/login/", {"username": "both", "password": "pw12345!"}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertIn("token", response.data)

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_username_is_made_unique(self, verify):
        User.objects.create_user(username="new.person", email="other@example.com", password="pw")
        User.objects.create_user(username="newperson", email="other2@example.com", password="pw")
        verify.return_value = google_claims()

        response = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "newperson2")

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_missing_user_meta_is_created_for_existing_account(self, verify):
        User.objects.create_user(username="old", email="old@gmail.com", password="pw")
        verify.return_value = google_claims(email="old@gmail.com")

        response = self.post({"provider": "google", "id_token": "good-token"})

        self.assertEqual(response.status_code, 200)
        self.assertTrue(UserMeta.objects.filter(user__username="old").exists())
        self.assertTrue(response.data["needs_profile"])

    @mock.patch("users.google_auth.verify_google_id_token", side_effect=ValueError("bad signature"))
    def test_invalid_token_is_rejected(self, verify):
        response = self.post({"provider": "google", "id_token": "forged"})
        self.assertEqual(response.status_code, 401)
        self.assertFalse(User.objects.exists())

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_unverified_email_is_rejected(self, verify):
        verify.return_value = google_claims(verified=False)
        response = self.post({"provider": "google", "id_token": "good-token"})
        self.assertEqual(response.status_code, 401)
        self.assertFalse(User.objects.exists())

    @mock.patch("users.google_auth.verify_google_id_token")
    def test_wrong_issuer_is_rejected(self, verify):
        verify.return_value = google_claims(iss="https://evil.example.com")
        response = self.post({"provider": "google", "id_token": "good-token"})
        self.assertEqual(response.status_code, 401)

    def test_missing_token_is_a_bad_request(self):
        response = self.post({"provider": "google"})
        self.assertEqual(response.status_code, 400)

    def test_unsupported_provider_is_a_bad_request(self):
        response = self.post({"provider": "facebook", "id_token": "x"})
        self.assertEqual(response.status_code, 400)

    @mock.patch.dict(os.environ, {"GOOGLE_WEB_CLIENT_ID": ""})
    def test_returns_503_when_google_sign_in_is_not_configured(self):
        response = self.post({"provider": "google", "id_token": "x"})
        self.assertEqual(response.status_code, 503)
