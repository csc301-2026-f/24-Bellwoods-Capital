"""Ensure existing notification call sites respect registration and logout."""
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from inbox.models import Chat
from .models import PushToken


class RegistrationSenderCompatibilityTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()
        cls.sender = User.objects.create_user(username='compat-sender', email='sender@compat.test')
        cls.recipient = User.objects.create_user(username='compat-recipient', email='recipient@compat.test')
        cls.other = User.objects.create_user(username='compat-other', email='other@compat.test')

    def setUp(self):
        # Django 3.0 shares setUpTestData objects in memory; use fresh instances
        # so a legacy-field mutation in one test cannot leak into another.
        User = get_user_model()
        self.sender = User.objects.get(pk=self.sender.pk)
        self.recipient = User.objects.get(pk=self.recipient.pk)
        self.other = User.objects.get(pk=self.other.pk)
        self.token = 'ExpoPushToken[compat-device]'
        self.chat = Chat.objects.create(name='Compatibility chat')
        self.chat.members.add(self.sender, self.recipient)
        self.chat.admins.add(self.sender)
        patcher = patch('notifications.expo.send_push_message', return_value={'accepted': True})
        self.send = patcher.start()
        self.addCleanup(patcher.stop)

    def register(self, user, token=None):
        self.client.force_authenticate(user=user)
        response = self.client.post(reverse('register-push-token'), {
            'expo_token': token or self.token, 'platform': 'android',
        }, format='json')
        self.assertIn(response.status_code, (200, 201))

    def unregister(self):
        self.client.force_authenticate(user=self.recipient)
        response = self.client.post(reverse('unregister-push-token'), {
            'expo_token': self.token,
        }, format='json')
        self.assertEqual(response.status_code, 204)

    def buddy_request(self):
        self.client.force_authenticate(user=self.sender)
        response = self.client.post(reverse('api-send-buddy-request'), {
            'from': self.sender.username, 'to': self.recipient.username,
        }, format='json')
        self.assertEqual(response.status_code, 200)

    def rename_chat(self):
        self.client.force_authenticate(user=self.sender)
        response = self.client.patch(reverse('api-rename-chat'), {
            'chat_id': str(self.chat.chat_id), 'new_name': 'Renamed chat',
        }, format='json')
        self.assertEqual(response.status_code, 200)

    def test_buddy_request_uses_registration_without_legacy_field(self):
        self.register(self.recipient)
        self.assertFalse(self.recipient.expo_token)
        self.buddy_request()
        # Registered devices must receive the routing metadata as well as the visible message.
        self.send.assert_called_once_with(
            self.token, title=None,
            body='You got a buddy request from compat-sender!', data={'type': 'buddy_request'},
        )

    def test_chat_notification_uses_registration_without_legacy_field(self):
        self.register(self.recipient)
        self.rename_chat()
        self.send.assert_called_once_with(
            self.token, title=None,
            body='compat-sender has renamed the chat to Renamed chat.', data=None,
        )

    def test_logout_stops_buddy_and_chat_pushes_despite_stale_legacy_field(self):
        self.recipient.expo_token = self.token
        self.recipient.save(update_fields=['expo_token'])
        self.register(self.recipient)
        self.unregister()
        self.buddy_request()
        self.rename_chat()
        self.send.assert_not_called()
        self.assertFalse(PushToken.objects.get(token=self.token).active)

    def test_logout_only_disables_the_current_device(self):
        self.register(self.recipient)
        second_token = 'ExpoPushToken[compat-second-device]'
        self.register(self.recipient, second_token)
        self.unregister()
        self.buddy_request()
        self.assertEqual(self.send.call_count, 1)
        self.assertEqual(self.send.call_args.args[0], second_token)

    def test_account_switch_reassigns_token_and_stops_previous_accounts_pushes(self):
        self.recipient.expo_token = self.token
        self.recipient.save(update_fields=['expo_token'])
        self.register(self.recipient)
        self.register(self.other)
        record = PushToken.objects.get(token=self.token)
        self.assertEqual(record.user_id, self.other.pk)
        self.assertEqual(PushToken.objects.filter(token=self.token).count(), 1)
        self.buddy_request()
        self.rename_chat()
        self.send.assert_not_called()

    def test_late_cleanup_from_previous_account_cannot_disable_new_owner(self):
        self.register(self.recipient)
        self.register(self.other)
        self.unregister()
        record = PushToken.objects.get(token=self.token)
        self.assertEqual(record.user_id, self.other.pk)
        self.assertTrue(record.active)
