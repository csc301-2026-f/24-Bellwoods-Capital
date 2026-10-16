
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

        self.client.post(self.register_url, data, format="json")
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
            self.client.post(
                self.register_url,
                {"expo_token": token},
                format="json"
            )

        self.assertEqual(
            PushToken.objects.filter(user=self.user).count(),
            2
        )

    # re-registering an inactive token should reactivate it
    def test_reactivate_token(self):
        PushToken.objects.create(
            user=self.user,
            token=self.token,
            active=False
        )

        self.client.post(
            self.register_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertTrue(
            PushToken.objects.get(token=self.token).active
        )

    # user should be able to unregister their own token
    def test_unregister_token(self):
        PushToken.objects.create(
            user=self.user,
            token=self.token
        )

        response = self.client.delete(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(
            PushToken.objects.filter(token=self.token).exists()
        )

    # user should not be able to unregister another user's token
    def test_cannot_unregister_other_user_token(self):
        PushToken.objects.create(
            user=self.other_user,
            token=self.token
        )

        self.client.delete(
            self.unregister_url,
            {"expo_token": self.token},
            format="json"
        )

        self.assertTrue(
            PushToken.objects.filter(
                user=self.other_user,
                token=self.token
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

        self.assertIn(response.status_code, [401, 403])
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
