from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from unittest.mock import patch

from .models import Chat, Message
from journeys.models import Quest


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


class ShareQuestMessageTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.sender = User.objects.create_user(
            username="share_sender", email="share_sender@example.com", password="testpass123",
        )
        self.recipient = User.objects.create_user(
            username="share_recipient", email="share_recipient@example.com", password="testpass123",
        )
        self.chat = Chat.objects.create(name="Share chat")
        self.chat.members.add(self.sender, self.recipient)
        self.quest = Quest.objects.create(name="Take a walk", description="Walk outside.")
        self.client.force_authenticate(user=self.sender)
        self.url = reverse("api-send-messages")

    @patch("inbox.views.send_push_to_user")
    def test_saves_invite_with_quest_details(self, send_push):
        response = self.client.post(self.url, {
            "chat_id": str(self.chat.chat_id), "content": "Try this quest!", "quest_id": self.quest.id,
            "quest_source": "built_in", "share_purpose": "invite", "reflection": "private note",
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        message = Message.objects.get(chat_id=self.chat)
        self.assertEqual(message.share_purpose, "invite")
        self.assertEqual(message.content, "Try this quest!")
        self.assertEqual(message.quest, self.quest)
        self.assertEqual(message.reflection, "")
        send_push.assert_called_once()

    def test_saves_reflection_for_share_and_rejects_invalid_share_data(self):
        response = self.client.post(self.url, {
            "chat_id": str(self.chat.chat_id), "content": "I finished this.", "quest_id": self.quest.id,
            "quest_source": "built_in", "share_purpose": "share", "reflection": "Felt calm.",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        message = Message.objects.get(chat_id=self.chat)
        self.assertEqual(message.reflection, "Felt calm.")
        serialized = self.client.get(reverse("api-get-messages", args=[self.chat.chat_id]))
        self.assertEqual(serialized.status_code, status.HTTP_200_OK)
        shared_message = serialized.data["messages"][0]
        self.assertEqual(shared_message["reflection"], "Felt calm.")
        self.assertEqual(shared_message["share_purpose"], "share")
        self.assertEqual(shared_message["quest"]["id"], self.quest.id)

        invalid = self.client.post(self.url, {
            "chat_id": str(self.chat.chat_id), "content": "  ", "quest_id": self.quest.id,
            "quest_source": "built_in", "share_purpose": "share",
        }, format="json")
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Message.objects.filter(chat_id=self.chat).count(), 1)

    def test_rejects_unknown_quest_source(self):
        response = self.client.post(self.url, {
            "chat_id": str(self.chat.chat_id), "content": "Try this quest!", "quest_id": self.quest.id,
            "quest_source": "unknown", "share_purpose": "invite",
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
