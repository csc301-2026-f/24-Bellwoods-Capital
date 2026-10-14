from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Chat, Message


class ChatAdminPermissionsTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.creator = User.objects.create_user(
            username="creator",
            email="creator@example.com",
            password="testpass123",
        )
        self.member = User.objects.create_user(
            username="member",
            email="member@example.com",
            password="testpass123",
        )
        self.other = User.objects.create_user(
            username="other",
            email="other@example.com",
            password="testpass123",
        )

        self.chat = Chat.objects.create(name="Test Chat")
        self.chat.members.add(self.creator, self.member, self.other)
        self.chat.admins.add(self.creator)

    def test_non_admin_cannot_add_member(self):
        new_user = get_user_model().objects.create_user(
            username="newbie",
            email="newbie@example.com",
            password="testpass123",
        )
        self.client.force_authenticate(user=self.member)
        url = reverse("api-add-member", args=[self.chat.chat_id])
        response = self.client.post(url, {"username": new_user.username}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.chat.refresh_from_db()
        self.assertFalse(self.chat.members.filter(pk=new_user.pk).exists())

    def test_admin_can_promote_member(self):
        self.client.force_authenticate(user=self.creator)
        url = reverse("api-add-chat-admin", args=[self.chat.chat_id])
        response = self.client.post(url, {"username": self.other.username}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.chat.refresh_from_db()
        self.assertTrue(self.chat.admins.filter(pk=self.other.pk).exists())

    def test_admin_cannot_leave_without_new_admin(self):
        self.client.force_authenticate(user=self.creator)
        url = reverse("api-leave-chat", args=[self.chat.chat_id])
        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.chat.refresh_from_db()
        self.assertTrue(self.chat.members.filter(pk=self.creator.pk).exists())

    def test_clear_chat_permissions(self):
        Message.objects.create(chat_id=self.chat, sender=self.creator, content="hello")

        non_admin_url = reverse("api-clear-chat", args=[self.chat.chat_id])
        self.client.force_authenticate(user=self.member)
        response = self.client.post(non_admin_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.creator)
        response = self.client.post(non_admin_url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Message.objects.filter(chat_id=self.chat).count(), 0)
