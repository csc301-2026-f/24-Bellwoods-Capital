"""Ensure existing notification call sites respect registration and logout."""
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from inbox.models import Chat, Message
from journeys.models import Quest, SubmittedQuest, AIGeneratedUserQuest
from users.models import AIGeneratedUserQuestLog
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
            body='You got a buddy request from compat-sender!',
            data={'type': 'buddy_request', 'from': 'compat-sender'},
        )

    def test_chat_notification_uses_registration_without_legacy_field(self):
        self.register(self.recipient)
        self.rename_chat()
        self.send.assert_called_once_with(
            self.token, title=None,
            body='compat-sender has renamed the chat to Renamed chat.', data=None,
        )

    def test_message_and_shared_quest_payloads_reach_registered_devices(self):
        # Exercise the real endpoints and token selection, mocking only Expo delivery.
        self.register(self.recipient)
        # Registering the sender also verifies messages never notify their sender.
        self.register(self.sender, 'ExpoPushToken[sender-device]')
        quest = Quest.objects.create(name='Standard quest', description='Test')
        submitted = SubmittedQuest.objects.create(name='User quest', description='Test')
        generated = AIGeneratedUserQuest.objects.create(name='AI quest', description='Test',
                                                        user_name=self.sender.username)
        # Completion notices are only allowed for the sender's own completed AI quest.
        AIGeneratedUserQuestLog.objects.create(user=self.sender, quest=generated)
        # Cover the app's generic send endpoint and the three dedicated quest endpoints.
        cases = [
            ('api-send-messages', {}, None),
            ('api-send-messages', {'message_type': 'System'}, None),
            ('api-send-messages', {'message_type': 'Share Quest', 'quest_id': quest.pk}, ('quest', quest)),
            ('api-send-messages', {'message_type': 'Share Submitted Quest', 'quest_id': submitted.pk}, ('submitted_quest', submitted)),
            ('api-send-quest-messages', {'quest_id': quest.pk}, ('quest', quest)),
            ('api-send-submitted-quest-messages', {'quest_id': submitted.pk}, ('submitted_quest', submitted)),
            ('api-send-ai-generated-user-quest-completion-messages', {'quest_id': generated.pk}, None),
        ]
        for route, extra, relation in cases:
            with self.subTest(route=route, extra=extra):
                self.send.reset_mock()
                # UUID primary keys are not chronological; identify the new row by set difference.
                before_ids = set(Message.objects.values_list("pk", flat=True))
                payload = {'chat_id': str(self.chat.pk), **extra}
                if route != 'api-send-ai-generated-user-quest-completion-messages':
                    payload['content'] = 'Hello'
                response = self.client.post(reverse(route), payload, format='json')
                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(Message.objects.count(), len(before_ids) + 1)
                message = Message.objects.exclude(pk__in=before_ids).get()
                if relation:
                    self.assertEqual(getattr(message, relation[0]), relation[1])
                separator = ':\n' if route == 'api-send-messages' else ':\n\n'
                # Routing metadata must be added without changing the visible notification body.
                self.send.assert_called_once_with(
                    self.token, title=None,
                    body=self.sender.username + separator + message.content,
                    data={'type': 'chat_message', 'chat_id': str(self.chat.pk)},
                )

    def test_membership_payloads_reach_registered_devices_and_respect_logout(self):
        # Mock only Expo delivery, exercising real endpoints and device-token selection.
        self.register(self.recipient)
        User = get_user_model()
        newcomer = User.objects.create_user(username='compat-new', email='new@compat.test')
        for logged_out in (False, True):
            if logged_out:
                # Revoked registrations must suppress membership pushes just like messages.
                self.unregister()
            self.client.force_authenticate(user=self.sender)
            for event in ('chat_created', 'chat_member_added', 'chat_member_left', 'chat_member_removed'):
                with self.subTest(event=event, logged_out=logged_out):
                    self.send.reset_mock()
                    # Fresh chats isolate mutations and keep normal cases above the deletion threshold.
                    chat = Chat.objects.create(name='Membership delivery')
                    chat.members.add(self.sender, self.recipient, self.other)
                    chat.admins.add(self.sender)
                    if event == 'chat_created':
                        response = self.client.post(reverse('api-create-chat'), {
                            'name': 'Membership delivery',
                            'members': [{'username': self.recipient.username}],
                        }, format='json')
                        chat_id = str(response.data['chat_id'])
                        body = 'compat-sender has added you to a new chat: Membership delivery.'
                    elif event == 'chat_member_added':
                        response = self.client.post(reverse('api-add-member', args=[chat.pk]), {
                            'username': newcomer.username,
                        }, format='json')
                        chat_id = str(chat.pk)
                        body = 'compat-sender has added compat-new to the chat'
                    elif event == 'chat_member_left':
                        self.client.force_authenticate(user=self.other)
                        response = self.client.delete(reverse('api-leave-chat', args=[chat.pk]))
                        chat_id = str(chat.pk)
                        body = 'compat-other has left the chat'
                    else:
                        response = self.client.patch(reverse('api-remove-chat-member'), {
                            'chat_id': str(chat.pk), 'to_remove': self.other.username,
                        }, format='json')
                        chat_id = str(chat.pk)
                        body = 'compat-sender has removed compat-other from the chat.'
                    self.client.force_authenticate(user=self.sender)
                    self.assertEqual(response.status_code, 200, response.data)
                    if logged_out:
                        self.send.assert_not_called()
                    else:
                        # Only the registered recipient's device should receive the unchanged body.
                        self.send.assert_called_once_with(self.token, title=None, body=body,
                                                          data={'type': event, 'chat_id': chat_id})

    def test_logged_out_device_does_not_receive_message_pushes(self):
        # Adding routing data must preserve logout's suppression of push delivery.
        self.register(self.recipient)
        self.unregister()
        self.client.force_authenticate(user=self.sender)
        response = self.client.post(reverse('api-send-messages'), {
            'chat_id': str(self.chat.pk), 'content': 'Hello',
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Message.objects.filter(chat_id=self.chat).count(), 1)
        self.send.assert_not_called()

    def test_silent_option_does_not_suppress_ordinary_messages_or_implicit_system_pushes(self):
        # Only a literal JSON false on a system message opts out; defaults remain compatible.
        self.register(self.recipient)
        self.client.force_authenticate(user=self.sender)
        for extra in ({'notify_members': False}, {'message_type': 'system'},
                      {'message_type': 'system', 'notify_members': 'false'}):
            with self.subTest(extra=extra):
                self.send.reset_mock()
                response = self.client.post(reverse('api-send-messages'), {
                    'chat_id': str(self.chat.pk), 'content': 'Still notify', **extra,
                }, format='json')
                self.assertEqual(response.status_code, 201)
                self.send.assert_called_once_with(self.token, title=None, body='compat-sender:\nStill notify',
                                                  data={'type': 'chat_message', 'chat_id': str(self.chat.pk)})

    def test_non_member_cannot_send_or_trigger_message_pushes(self):
        # Rejected requests must neither create messages nor send notifications.
        self.register(self.recipient)
        self.client.force_authenticate(user=self.other)
        for route in ('api-send-messages', 'api-send-quest-messages',
                      'api-send-submitted-quest-messages', 'api-send-ai-generated-user-quest-completion-messages'):
            with self.subTest(route=route):
                response = self.client.post(reverse(route), {
                    'chat_id': str(self.chat.pk), 'content': 'Hello',
                }, format='json')
                self.assertEqual(response.status_code, 403)
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
        self.send.assert_not_called()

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
