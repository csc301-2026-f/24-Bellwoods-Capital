from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from unittest.mock import patch

from .models import Chat, Message
from journeys.models import AIGeneratedUserQuest, Quest
from users.models import AIGeneratedUserQuestLog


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
        # Quest IDs are table-local and may collide, so give the AI quest the built-in quest's
        # ID on purpose: the server must never infer a quest's type from the number alone.
        self.ai_quest = AIGeneratedUserQuest.objects.create(id=self.quest.id, user_name=self.sender.username,
            name="Personal AI quest", description="Try something new.")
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

    def test_standard_endpoint_rejects_ai_quest_shares_with_and_without_share_metadata(self):
        requests = [
            {"quest_source": "ai_generated", "share_purpose": purpose}
            for purpose in ("invite", "share")
        ] + [
            {"message_type": "Share AI Generated Quest"},
        ]
        for extra in requests:
            with self.subTest(request=extra):
                response = self.client.post(self.url, {
                    "chat_id": str(self.chat.chat_id), "content": "Try this quest!", "quest_id": self.ai_quest.id,
                    **extra,
                }, format="json")
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(response.data["error"], "AI quests are personal and cannot be shared.")
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())

    def test_retired_legacy_endpoint_rejects_even_ambiguous_minimal_payload(self):
        response = self.client.post(reverse("api-send-ai-generated-user-quest-messages"), {
            "chat_id": str(self.chat.chat_id), "quest_id": self.ai_quest.id,
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Message.objects.count(), 0)

    def complete_ai_quest(self, user, quest):
        AIGeneratedUserQuestLog.objects.create(user=user, quest=quest)

    def post_completion(self, quest_id, **extra):
        return self.client.post(reverse("api-send-ai-generated-user-quest-completion-messages"), {
            "chat_id": str(self.chat.chat_id), "quest_id": quest_id, **extra,
        }, format="json")

    @patch("inbox.views.send_push_to_user")
    def test_completion_endpoint_sends_generic_text_only_notice(self, send_push):
        self.complete_ai_quest(self.sender, self.ai_quest)
        response = self.post_completion(self.ai_quest.id)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        message = Message.objects.get(chat_id=self.chat)
        self.assertIsNone(message.ai_generated_user_quest)
        self.assertEqual(message.content, "share_sender completed a personal AI quest!")
        send_push.assert_called_once()
        self.assertNotIn(self.ai_quest.name, send_push.call_args.args[2])

        # Recipients only see the generic notice: no quest name, details or attachment.
        self.client.force_authenticate(user=self.recipient)
        history = self.client.get(reverse("api-get-messages", args=[self.chat.chat_id]))
        self.assertEqual(history.status_code, status.HTTP_200_OK)
        [seen] = history.data["messages"]
        self.assertEqual(seen["content"], "share_sender completed a personal AI quest!")
        self.assertIsNone(seen["ai_generated_user_quest"])
        self.assertIsNone(seen["quest"])
        self.assertNotIn(self.ai_quest.name, str(seen))
        self.assertNotIn(self.ai_quest.description, str(seen))

    @patch("inbox.views.send_push_to_user")
    def test_completion_endpoint_rejects_another_users_quest(self, send_push):
        # Explicit ID: setUp's explicit ID leaves the table's sequence behind.
        others_quest = AIGeneratedUserQuest.objects.create(id=self.ai_quest.id + 500, user_name=self.recipient.username,
            name="Recipient's private quest", description="Private.")
        # Even a quest the other user completed can't be announced by someone else.
        self.complete_ai_quest(self.recipient, others_quest)
        self.complete_ai_quest(self.sender, others_quest)
        response = self.post_completion(others_quest.id)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
        send_push.assert_not_called()

    @patch("inbox.views.send_push_to_user")
    def test_completion_endpoint_rejects_uncompleted_or_missing_quest(self, send_push):
        response = self.post_completion(self.ai_quest.id)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        missing = self.post_completion(self.ai_quest.id + 999)
        self.assertEqual(missing.status_code, status.HTTP_404_NOT_FOUND)
        bad_chat = self.client.post(reverse("api-send-ai-generated-user-quest-completion-messages"), {
            "chat_id": "not-a-uuid", "quest_id": self.ai_quest.id,
        }, format="json")
        self.assertEqual(bad_chat.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())
        send_push.assert_not_called()

    def test_dedicated_completion_endpoint_rejects_shared_response(self):
        response = self.client.post(reverse("api-send-ai-generated-user-quest-completion-messages"), {
            "chat_id": str(self.chat.chat_id), "quest_id": self.ai_quest.id,
            "response": "Try this personal quest.",
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error"], "AI quest responses are personal and cannot be shared.")
        self.assertFalse(Message.objects.filter(chat_id=self.chat).exists())

    def test_existing_ai_share_messages_remain_readable(self):
        message = Message.objects.create(chat_id=self.chat, sender=self.sender, content="Old share",
            message_type=Message.MessageType.SHARE_AI_GENERATED_QUEST,
            ai_generated_user_quest=self.ai_quest, share_purpose="invite")
        response = self.client.get(reverse("api-get-messages", args=[self.chat.chat_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["messages"]), 1)
        serialized = response.data["messages"][0]
        self.assertEqual(serialized["m_id"], str(message.m_id))
        self.assertEqual(serialized["ai_generated_user_quest"]["id"], self.ai_quest.id)
        self.assertEqual(serialized["share_purpose"], "invite")
