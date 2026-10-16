from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import PushToken


class PushTokenTests(APITestCase):

    def setUp(self):
        User = get_user_model()

        self.user = User.objects.create_user(
            username="alice",
            email="alice@example.com",
            password="testpassword123"
        )

        self.other_user = User.objects.create_user(
            username="bob",
            email="bob@example.com",
            password="testpassword123"
        )

        self.client.force_authenticate(user=self.user)

        self.register_url = reverse("register-push-token")
        self.unregister_url = reverse("unregister-push-token")

        self.token = "ExponentPushToken[abc123]"

    # verify that a user can register a new push token
    def test_register_token(self):
        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            PushToken.objects.filter(
                user=self.user,
                token=self.token,
                active=True
            ).exists()
        )

    # registering the same token twice should not create duplicates
    def test_duplicate_registration(self):
        data = {"expo_token": self.token}

        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, 201)
        response = self.client.post(
            self.register_url, data, format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(PushToken.objects.count(), 1)

    # user should be able to register multiple devices
    def test_multiple_devices(self):
        tokens = [
            "ExponentPushToken[abc123]",
            "ExponentPushToken[def456]"
        ]

        for token in tokens:
            response = self.client.post(
                self.register_url,
                {"expo_token": token},
                format="json"
            )
            self.assertEqual(response.status_code, 201)

        self.assertEqual(
            PushToken.objects.filter(user=self.user).count(),
            2
        )

    # re-registering an inactive token should reactivate it
    def test_reactivate_token(self):
        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )
        self.assertEqual(response.status_code, 201)
        push_token = PushToken.objects.get(token=self.token)

        response = self.client.post(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )
        self.assertEqual(response.status_code, 204)
        push_token.refresh_from_db()
        self.assertFalse(push_token.active)

        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        push_token.refresh_from_db()
        self.assertTrue(push_token.active)
        self.assertEqual(PushToken.objects.count(), 1)

    # user should be able to unregister their own token
    def test_unregister_token(self):
        push_token = PushToken.objects.create(
            user=self.user,
            token=self.token
        )
        other_device = PushToken.objects.create(
            user=self.user,
            token="ExpoPushToken[other-device]"
        )

        response = self.client.post(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 204)
        push_token.refresh_from_db()
        other_device.refresh_from_db()
        self.assertFalse(push_token.active)
        self.assertTrue(other_device.active)

    # user should not be able to unregister another user's token
    def test_cannot_unregister_other_user_token(self):
        PushToken.objects.create(
            user=self.other_user,
            token=self.token
        )

        response = self.client.post(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 204)
        self.assertTrue(
            PushToken.objects.filter(
                user=self.other_user,
                token=self.token,
                active=True,
            ).exists()
        )

    # do not allow unauthenticated users to register tokens
    def test_unauthenticated_registration(self):
        self.client.force_authenticate(user=None)

        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(PushToken.objects.count(), 0)

    def test_unauthenticated_unregistration(self):
        push_token = PushToken.objects.create(user=self.user, token=self.token)
        self.client.force_authenticate(user=None)

        response = self.client.post(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 401)
        push_token.refresh_from_db()
        self.assertTrue(push_token.active)

    def test_token_reassignment(self):
        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )
        self.assertEqual(response.status_code, 201)
        push_token = PushToken.objects.get(token=self.token)
        self.assertEqual(push_token.user, self.user)

        self.client.force_authenticate(user=self.other_user)
        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        push_token.refresh_from_db()
        self.assertEqual(push_token.user, self.other_user)
        self.assertTrue(push_token.active)
        self.assertEqual(PushToken.objects.count(), 1)

        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )
        self.assertEqual(response.status_code, 204)
        push_token.refresh_from_db()
        self.assertTrue(push_token.active)

    def test_register_with_platform(self):
        for platform in ("ios", "android"):
            with self.subTest(platform=platform):
                token = "ExpoPushToken[{}]".format(platform)
                response = self.client.post(
                    self.register_url,
                    {"expo_token": token, "platform": platform},
                    format="json"
                )

                self.assertEqual(response.status_code, 201)
                self.assertEqual(
                    PushToken.objects.get(token=token).platform, platform
                )

    def test_registration_updates_platform(self):
        push_token = PushToken.objects.create(
            user=self.user, token=self.token, platform="ios"
        )

        response = self.client.post(
            self.register_url,
            {"expo_token": self.token, "platform": "android"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        push_token.refresh_from_db()
        self.assertEqual(push_token.platform, "android")

    def test_registration_without_platform_preserves_existing_value(self):
        push_token = PushToken.objects.create(
            user=self.user, token=self.token, platform="ios"
        )

        response = self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        push_token.refresh_from_db()
        self.assertEqual(push_token.platform, "ios")

    def test_invalid_platform(self):
        response = self.client.post(
            self.register_url,
            {"expo_token": self.token, "platform": "windows"},
            format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(PushToken.objects.count(), 0)

    def test_unregister_missing_token_is_idempotent(self):
        response = self.client.post(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 204)
        self.assertEqual(PushToken.objects.count(), 0)

    # reject invalid expo tokens
    def test_invalid_token(self):
        response = self.client.post(
            self.register_url,
            {"expo_token": "invalid-token"},
            format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(PushToken.objects.count(), 0)
