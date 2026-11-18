import json
from unittest.mock import call, patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from requests import Response
from requests.exceptions import ConnectionError, Timeout
from rest_framework.test import APITestCase

from .expo import MAX_ATTEMPTS, REQUEST_TIMEOUT, send_push_message, send_push_to_user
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


class PushSendingTests(TestCase):
    """Mock HTTP responses while exercising the real pinned Expo SDK."""

    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.user = User.objects.create_user(
            username="push-alice", email="push-alice@example.com"
        )
        cls.other_user = User.objects.create_user(
            username="push-bob", email="push-bob@example.com"
        )

    def setUp(self):
        post_patch = patch("exponent_server_sdk.requests.Session.post")
        sleep_patch = patch("notifications.expo.time.sleep")
        self.post = post_patch.start()
        self.addCleanup(post_patch.stop)
        self.sleep = sleep_patch.start()
        self.addCleanup(sleep_patch.stop)
        self.post.return_value = self.response()

    @staticmethod
    def response(payload=None, status=200):
        response = Response()
        response.status_code = status
        response._content = json.dumps(
            payload if payload is not None else {
                "data": [{"status": "ok", "id": "ticket-123"}]
            }
        ).encode()
        return response

    @classmethod
    def ticket_error(cls, code):
        return cls.response({"data": [{
            "status": "error", "message": "Rejected by Expo",
            "details": {"error": code},
        }]})

    def register(self, token="ExpoPushToken[alice]", **kwargs):
        return PushToken.objects.create(
            user=kwargs.pop("user", self.user), token=token, **kwargs
        )

    def payload(self, index=-1):
        return json.loads(self.post.call_args_list[index].kwargs["data"])[0]

    def assert_counts(self, result, attempted, accepted, failed):
        self.assertEqual(
            {key: result[key] for key in ("attempted", "accepted", "failed")},
            {"attempted": attempted, "accepted": accepted, "failed": failed},
        )

    def test_send_title_body_and_data_with_both_token_formats(self):
        for token in ("ExponentPushToken[legacy]", "ExpoPushToken[current]"):
            with self.subTest(token=token):
                result = send_push_message(
                    token, "Keep your streak", "Complete a quest", {"type": "streak"}
                )

                self.assertEqual(result, {
                    "token": token, "accepted": True, "attempts": 1,
                    "ticket_id": "ticket-123", "error": None,
                })
                self.assertEqual(self.payload(), {
                    "to": token, "title": "Keep your streak",
                    "body": "Complete a quest", "data": {"type": "streak"},
                })
                self.assertEqual(self.post.call_args.args[0], "https://exp.host/--/api/v2/push/send")
                self.assertEqual(self.post.call_args.kwargs["timeout"], REQUEST_TIMEOUT)
        self.sleep.assert_not_called()

    def test_optional_data_and_empty_body(self):
        result = send_push_message("ExpoPushToken[alice]", "Title", "")

        self.assertTrue(result["accepted"])
        self.assertEqual(self.payload(), {
            "to": "ExpoPushToken[alice]", "title": "Title", "body": "",
        })

    def test_existing_body_only_call(self):
        result = send_push_message("ExponentPushToken[alice]", "Buddy request!")

        self.assertTrue(result["accepted"])
        self.assertEqual(self.payload(), {
            "to": "ExponentPushToken[alice]", "body": "Buddy request!",
        })

    def test_multiple_devices_excludes_inactive_and_other_users(self):
        first = self.register()
        second = self.register("ExponentPushToken[second]")
        self.register("ExpoPushToken[inactive]", active=False)
        self.register("ExpoPushToken[bob]", user=self.other_user)

        result = send_push_to_user(self.user, "Title", "Body", {"route": "quests"})

        self.assert_counts(result, 2, 2, 0)
        self.assertEqual(self.post.call_count, 2)
        self.assertEqual([item["token"] for item in result["results"]], [first.token, second.token])
        for index in range(2):
            self.assertEqual(self.payload(index)["data"], {"route": "quests"})

    def test_no_active_devices(self):
        self.register(active=False)

        result = send_push_to_user(self.user, "Title", "Body")

        self.assert_counts(result, 0, 0, 0)
        self.assertEqual(result["results"], [])
        self.post.assert_not_called()

    def test_no_registered_devices(self):
        result = send_push_to_user(self.user, "Title", "Body")

        self.assert_counts(result, 0, 0, 0)
        self.post.assert_not_called()

    def test_invalid_tokens_do_not_reach_expo(self):
        for token in (None, "invalid", "ExpoPushToken[]", "ExponentPushToken[x]trailing", "ExpoPushToken[[x]]"):
            with self.subTest(token=token):
                result = send_push_message(token, "Title", "Body")
                self.assertFalse(result["accepted"])
                self.assertEqual(result["error"], "InvalidPushToken")
                self.assertEqual(result["attempts"], 0)
        self.post.assert_not_called()
        self.sleep.assert_not_called()

    def test_invalid_stored_token_does_not_block_next_device(self):
        self.register("invalid-stored-token")
        self.register()

        result = send_push_to_user(self.user, "Title", "Body")

        self.assert_counts(result, 2, 1, 1)
        self.assertEqual(result["results"][0]["error"], "InvalidPushToken")
        self.post.assert_called_once()

    def test_unregistered_token_deactivated_and_other_device_receives(self):
        expired = self.register()
        active = self.register("ExpoPushToken[second]")
        self.post.side_effect = [self.ticket_error("DeviceNotRegistered"), self.response()]

        result = send_push_to_user(self.user, "Title", "Body")

        self.assert_counts(result, 2, 1, 1)
        self.assertEqual(result["results"][0]["error"], "DeviceNotRegistered")
        expired.refresh_from_db()
        active.refresh_from_db()
        self.assertFalse(expired.active)
        self.assertGreater(expired.updated_at, expired.created_at)
        self.assertTrue(active.active)
        self.sleep.assert_not_called()

        self.post.side_effect = None
        self.post.reset_mock()
        self.assert_counts(send_push_to_user(self.user, "Title", "Body"), 1, 1, 0)
        self.post.assert_called_once()

    def test_permanent_ticket_errors_are_not_retried_or_deactivated(self):
        device = self.register()
        for code in ("MessageTooBig", "InvalidCredentials", "MismatchSenderId", "UnknownError"):
            with self.subTest(code=code):
                self.post.reset_mock()
                self.post.return_value = self.ticket_error(code)

                result = send_push_to_user(self.user, "Title", "Body")

                self.assert_counts(result, 1, 0, 1)
                self.assertEqual(result["results"][0]["error"], code)
                self.post.assert_called_once()
                device.refresh_from_db()
                self.assertTrue(device.active)
        self.sleep.assert_not_called()

    def test_network_failure_then_success(self):
        self.register()
        for error in (ConnectionError("offline"), Timeout("timed out")):
            with self.subTest(error=type(error).__name__):
                self.post.reset_mock()
                self.sleep.reset_mock()
                self.post.side_effect = [error, self.response()]

                result = send_push_to_user(self.user, "Title", "Body")

                self.assert_counts(result, 1, 1, 0)
                self.assertEqual(result["results"][0]["attempts"], 2)
                self.assertIsNone(result["results"][0]["error"])
                self.sleep.assert_called_once_with(1)

    def test_exhausted_network_retries_do_not_block_next_device(self):
        first = self.register()
        self.register("ExpoPushToken[second]")
        self.post.side_effect = [ConnectionError("offline")] * MAX_ATTEMPTS + [self.response()]

        result = send_push_to_user(self.user, "Title", "Body")

        self.assert_counts(result, 2, 1, 1)
        self.assertEqual(result["results"][0]["attempts"], MAX_ATTEMPTS)
        self.assertEqual(result["results"][0]["error"], "ConnectionError")
        self.assertEqual(self.post.call_count, MAX_ATTEMPTS + 1)
        self.assertEqual(self.sleep.call_args_list, [call(1), call(2)])
        first.refresh_from_db()
        self.assertTrue(first.active)

    def test_temporary_http_and_expo_api_errors_are_retried(self):
        for status in (429, 500, 503):
            for payload in ({}, {"data": []}, {"errors": [{"code": "API_ERROR"}]}):
                with self.subTest(status=status, payload=payload):
                    self.post.reset_mock()
                    self.sleep.reset_mock()
                    self.post.side_effect = [self.response(payload, status), self.response()]

                    result = send_push_message("ExpoPushToken[alice]", "Title", "Body")

                    self.assertTrue(result["accepted"])
                    self.assertEqual(result["attempts"], 2)
                    self.sleep.assert_called_once_with(1)

    def test_http_error_with_non_json_response_is_retried(self):
        response = self.response(status=503)
        response._content = b"Service unavailable"
        self.post.side_effect = [response, self.response()]

        result = send_push_message("ExpoPushToken[alice]", "Title", "Body")

        self.assertTrue(result["accepted"])
        self.assertEqual(result["attempts"], 2)

    def test_rate_limit_ticket_and_request_errors_are_retried(self):
        for response in (
            self.ticket_error("MessageRateExceeded"),
            self.response({"errors": [{"code": "TOO_MANY_REQUESTS"}]}),
        ):
            with self.subTest(response=response.json()):
                self.post.side_effect = [response, self.response()]

                result = send_push_message("ExpoPushToken[alice]", "Title", "Body")

                self.assertTrue(result["accepted"])
                self.assertEqual(result["attempts"], 2)

    def test_rate_limit_retries_are_bounded(self):
        self.post.return_value = self.ticket_error("MessageRateExceeded")

        result = send_push_message("ExpoPushToken[alice]", "Title", "Body")

        self.assertFalse(result["accepted"])
        self.assertEqual(result["error"], "MessageRateExceeded")
        self.assertEqual(self.post.call_count, MAX_ATTEMPTS)
        self.assertEqual(self.sleep.call_args_list, [call(1), call(2)])

    def test_permanent_request_errors_allow_other_devices_to_continue(self):
        self.register()
        self.register("ExpoPushToken[second]")
        for response in (
            self.response({"errors": [{"code": "VALIDATION_ERROR"}]}, 400),
            self.response({"data": []}, 401),
        ):
            with self.subTest(response=response.json()):
                self.post.reset_mock()
                self.post.side_effect = [response, self.response()]

                result = send_push_to_user(self.user, "Title", "Body")

                self.assert_counts(result, 2, 1, 1)
                self.assertEqual(self.post.call_count, 2)
                self.assertEqual(result["results"][0]["attempts"], 1)
        self.sleep.assert_not_called()

    def test_malformed_responses_allow_other_devices_to_continue(self):
        self.register()
        self.register("ExpoPushToken[second]")
        for payload in (
            {}, {"data": []}, {"data": [None]}, {"data": None},
            {"errors": [None]}, {"errors": "malformed"},
        ):
            with self.subTest(payload=payload):
                self.post.side_effect = [self.response(payload), self.response()]

                result = send_push_to_user(self.user, "Title", "Body")

                self.assert_counts(result, 2, 1, 1)
        self.sleep.assert_not_called()

    def test_non_json_response_returns_failure(self):
        self.post.return_value._content = b"Not JSON"

        result = send_push_message("ExpoPushToken[alice]", "Title", "Body")

        self.assertFalse(result["accepted"])
        self.assertEqual(result["error"], "PushServerError")
        self.post.assert_called_once()

    def test_non_serializable_data_returns_failure(self):
        result = send_push_message("ExpoPushToken[alice]", "Title", "Body", {"bad": object()})

        self.assertFalse(result["accepted"])
        self.assertEqual(result["error"], "InvalidPayloadOrResponse")
        self.post.assert_not_called()

    def test_buddy_request_keeps_existing_notification_body(self):
        from rest_framework.test import APIClient

        self.register("ExpoPushToken[bob]", user=self.other_user)

        client = APIClient()
        client.force_authenticate(user=self.user)
        response = client.post(reverse("api-send-buddy-request"), {
            "from": self.user.username, "to": self.other_user.username,
        }, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["response"], "Buddy request sent!")
        self.assertEqual(self.payload()["body"], "You got a buddy request from push-alice!")
        # Tapping it opens Buddy requests in the app.
        self.assertEqual(self.payload()["data"], {"type": "buddy_request", "from": "push-alice"})
