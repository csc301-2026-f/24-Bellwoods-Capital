"""A push notification identifies a chat but never authorizes reading it."""
from uuid import uuid4

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Chat, Message


class MessageReadAccessTests(APITestCase):
    def setUp(self):
        users = get_user_model()
        self.member = users.objects.create_user(username='reader', email='reader@test.local')
        self.other = users.objects.create_user(username='outsider', email='outsider@test.local')
        self.chat = Chat.objects.create(name='Private conversation')
        self.chat.members.add(self.member)
        self.message = Message.objects.create(chat_id=self.chat, sender=self.member, content='Private message')
        self.url = reverse('api-get-messages', args=[self.chat.pk])

    def test_member_can_read_messages(self):
        self.client.force_authenticate(self.member)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['messages'][0]['content'], 'Private message')

    def test_removed_recipient_cannot_read_from_saved_notification(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.get(self.url).status_code, 200)
        self.chat.members.remove(self.member)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 403)
        self.assertNotIn('messages', response.data)
        self.assertNotIn('Private message', str(response.data))

    def test_non_member_cannot_read(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_missing_chat_returns_not_found(self):
        self.client.force_authenticate(self.member)
        self.assertEqual(self.client.get(reverse('api-get-messages', args=[uuid4()])).status_code, 404)

    def test_read_requires_authentication(self):
        self.assertIn(self.client.get(self.url).status_code, (401, 403))
