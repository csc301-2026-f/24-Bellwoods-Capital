"""Regression coverage for membership notification routing and chat deletion.

Real API calls exercise membership mutations; only external push delivery is mocked.
Payload assertions verify the backend supplies the frontend's chat routing data.
"""
from unittest.mock import call, patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Chat, Message


class MembershipNotificationTests(APITestCase):
    def setUp(self):
        # Three members keep normal leave/removal cases separate from chat deletion.
        User = get_user_model()
        self.admin, self.member, self.other, self.outsider = [
            User.objects.create_user(username=name, email=name + '@membership.test')
            for name in ('admin', 'member', 'other', 'outsider')
        ]
        self.chat = Chat.objects.create(name='Membership chat')
        self.chat.members.add(self.admin, self.member, self.other)
        self.chat.admins.add(self.admin)
        self.client.force_authenticate(user=self.admin)
        # No network calls or real device notifications are sent by these tests.
        patcher = patch('inbox.views.send_push_to_user')
        self.send = patcher.start()
        self.addCleanup(patcher.stop)

    def assert_pushes(self, recipients, event, body, chat_id=None):
        # Exact calls protect both routing data and existing wording/recipient behavior.
        expected = [call(user, None, body, data={
            'type': event, 'chat_id': str(chat_id or self.chat.pk),
        }) for user in recipients]
        self.send.assert_has_calls(expected, any_order=True)
        self.assertEqual(self.send.call_count, len(expected))

    def test_created_chat_notifies_invitees_with_new_chat_id(self):
        # The creator should never receive their own membership push.
        response = self.client.post(reverse('api-create-chat'), {
            'name': 'New chat', 'members': [{'username': self.member.username}],
        }, format='json')
        self.assertEqual(response.status_code, 200)
        chat = Chat.objects.get(pk=response.data['chat_id'])
        self.assertEqual(set(chat.members.all()), {self.admin, self.member})
        self.assert_pushes([self.member], 'chat_created',
                           'admin has added you to a new chat: New chat.', chat.pk)

    def test_added_member_and_existing_members_receive_chat_id(self):
        # Include the newly added member while excluding the acting admin.
        response = self.client.post(reverse('api-add-member', args=[self.chat.pk]), {
            'username': self.outsider.username,
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.chat.members.filter(pk=self.outsider.pk).exists())
        self.assert_pushes([self.member, self.other, self.outsider], 'chat_member_added',
                           'admin has added outsider to the chat')

    def test_leave_notifies_remaining_members_only(self):
        # A non-admin can leave without violating the last-admin rule.
        self.client.force_authenticate(user=self.member)
        response = self.client.delete(reverse('api-leave-chat', args=[self.chat.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertFalse(self.chat.members.filter(pk=self.member.pk).exists())
        self.assert_pushes([self.admin, self.other], 'chat_member_left',
                           'member has left the chat')

    def test_removal_notifies_remaining_members_only(self):
        # Preserve current behavior: neither the actor nor removed user gets this push.
        response = self.client.patch(reverse('api-remove-chat-member'), {
            'chat_id': str(self.chat.pk), 'to_remove': self.member.username,
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(self.chat.members.filter(pk=self.member.pk).exists())
        self.assert_pushes([self.other], 'chat_member_removed',
                           'admin has removed member from the chat.')

    def test_leave_after_posting_own_left_message_records_and_pushes_it_once(self):
        # The App Store build (1.4) posts "<name> has left the chat." itself, then leaves.
        self.client.force_authenticate(user=self.member)
        posted = self.client.post(reverse('api-send-messages'), {
            'chat_id': str(self.chat.pk), 'content': 'member has left the chat.', 'message_type': 'system',
        }, format='json')
        self.assertEqual(posted.status_code, 201)
        # Posting it already pushed it to each remaining member.
        self.assertEqual({c.args[0] for c in self.send.call_args_list}, {self.admin, self.other})
        self.send.reset_mock()
        response = self.client.delete(reverse('api-leave-chat', args=[self.chat.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertFalse(self.chat.members.filter(pk=self.member.pk).exists())
        self.assertEqual(Message.objects.filter(chat_id=self.chat, content='member has left the chat.',
                                                message_type=Message.MessageType.SYSTEM).count(), 1)
        self.send.assert_not_called()  # no second "has left" push

    def test_leave_that_deletes_chat_still_notifies_remaining_recipient(self):
        # Capture the original UUID: deleting a Django model clears its primary key.
        self.chat.members.remove(self.other)
        chat_id = self.chat.pk
        self.client.force_authenticate(user=self.member)
        response = self.client.delete(reverse('api-leave-chat', args=[chat_id]))
        self.assertEqual(response.status_code, 200)
        self.assertFalse(Chat.objects.filter(pk=chat_id).exists())
        self.assert_pushes([self.admin], 'chat_member_left',
                           'member has left the chat', chat_id)

    def test_removal_that_deletes_chat_succeeds_without_notifying_actor(self):
        # With only the actor left, there are no eligible notification recipients.
        self.chat.members.remove(self.other)
        chat_id = self.chat.pk
        response = self.client.patch(reverse('api-remove-chat-member'), {
            'chat_id': str(chat_id), 'to_remove': self.member.username,
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(Chat.objects.filter(pk=chat_id).exists())
        self.send.assert_not_called()

    def test_last_admin_cannot_leave_or_send_pushes(self):
        # A rejected action must preserve membership and emit no notification.
        response = self.client.delete(reverse('api-leave-chat', args=[self.chat.pk]))
        self.assertEqual(response.status_code, 400)
        self.assertTrue(self.chat.members.filter(pk=self.admin.pk).exists())
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
        self.send.assert_not_called()

    def test_membership_actions_and_history_entries_send_only_one_push_per_recipient(self):
        # Add/create/remove keep silent companion entries; leave history belongs to the endpoint.
        for event in ('chat_created', 'chat_member_added', 'chat_member_left', 'chat_member_removed'):
            with self.subTest(event=event):
                chat = Chat.objects.create(name='Duplicate regression')
                chat.members.add(self.admin, self.member, self.other)
                chat.admins.add(self.admin)
                self.client.force_authenticate(user=self.admin)
                self.send.reset_mock()
                if event == 'chat_created':
                    response = self.client.post(reverse('api-create-chat'), {
                        'name': 'Duplicate regression', 'members': [{'username': self.member.username}],
                    }, format='json')
                    chat = Chat.objects.get(pk=response.data['chat_id'])
                elif event == 'chat_member_added':
                    response = self.client.post(reverse('api-add-member', args=[chat.pk]), {
                        'username': self.outsider.username,
                    }, format='json')
                elif event == 'chat_member_removed':
                    response = self.client.patch(reverse('api-remove-chat-member'), {
                        'chat_id': str(chat.pk), 'to_remove': self.other.username,
                    }, format='json')
                else:
                    self.client.force_authenticate(user=self.other)
                if event == 'chat_member_left':
                    response = self.client.delete(reverse('api-leave-chat', args=[chat.pk]))
                    self.assertEqual(Message.objects.filter(chat_id=chat, sender=self.other,
                        content='other has left the chat.', message_type=Message.MessageType.SYSTEM).count(), 1)
                else:
                    history = self.client.post(reverse('api-send-messages'), {
                        'chat_id': str(chat.pk), 'content': 'Membership history',
                        'message_type': 'system', 'notify_members': False,
                    }, format='json')
                    self.assertEqual(history.status_code, 201)
                    self.assertTrue(Message.objects.filter(chat_id=chat, content='Membership history').exists())
                self.assertEqual(response.status_code, 200)
                # Each eligible recipient gets exactly one routed membership push, never a system push.
                actor = self.other if event == 'chat_member_left' else self.admin
                recipients = list(chat.members.exclude(pk=actor.pk))
                self.assertEqual(self.send.call_count, len(recipients))
                self.assertEqual({item.args[0].pk for item in self.send.call_args_list},
                                 {user.pk for user in recipients})
                for item in self.send.call_args_list:
                    self.assertEqual(item.kwargs['data'], {'type': event, 'chat_id': str(chat.pk)})

    def test_non_admin_cannot_add_or_remove_members_or_send_pushes(self):
        # Routing metadata must never bypass existing membership permissions.
        self.client.force_authenticate(user=self.member)
        added = self.client.post(reverse('api-add-member', args=[self.chat.pk]), {
            'username': self.outsider.username,
        }, format='json')
        removed = self.client.patch(reverse('api-remove-chat-member'), {
            'chat_id': str(self.chat.pk), 'to_remove': self.other.username,
        }, format='json')
        self.assertEqual(added.status_code, 403)
        self.assertEqual(removed.status_code, 403)
        self.assertFalse(self.chat.members.filter(pk=self.outsider.pk).exists())
        self.assertTrue(self.chat.members.filter(pk=self.other.pk).exists())
        self.send.assert_not_called()

    def test_failed_leave_does_not_change_membership_or_emit_history(self):
        # Simulate failure after removing a member; the atomic operation must roll back.
        self.client.force_authenticate(user=self.member)
        manager_class = Chat.members.related_manager_cls
        remove = manager_class.remove

        def fail_after_removal(manager, *users):
            remove(manager, *users)
            raise RuntimeError('Membership update failed')

        with patch.object(manager_class, 'remove', new=fail_after_removal):
            with self.assertRaises(RuntimeError):
                self.client.delete(reverse('api-leave-chat', args=[self.chat.pk]))
        self.assertTrue(self.chat.members.filter(pk=self.member.pk).exists())
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
        self.send.assert_not_called()

    def test_silent_system_messages_normalize_case_before_suppressing_pushes(self):
        # All accepted spellings normalize to SYS before checking the silent flag.
        for value in ('system', 'System', 'SYSTEM'):
            with self.subTest(message_type=value):
                response = self.client.post(reverse('api-send-messages'), {
                    'chat_id': str(self.chat.pk), 'content': 'History ' + value,
                    'message_type': value, 'notify_members': False,
                }, format='json')
                self.assertEqual(response.status_code, 201)
                self.assertEqual(Message.objects.get(content='History ' + value).message_type,
                                 Message.MessageType.SYSTEM)
        self.send.assert_not_called()

    def test_authenticated_non_member_cannot_leave_or_create_history(self):
        # Match the approved read/send API: authentication succeeds, but membership is required.
        self.client.force_authenticate(user=self.outsider)
        response = self.client.delete(reverse('api-leave-chat', args=[self.chat.pk]))
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data, {'detail': 'You are not a member of this chat.'})
        self.assertEqual(self.chat.members.count(), 3)
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
        self.send.assert_not_called()
