"""A set of serializers for chat models"""

from rest_framework import serializers

from users.serializers import UserMetaSerializer
from users.models import User
from inbox.models import Chat, Message, ChatAccessHistory
from journeys.serializers import QuestSerializer, SubmittedQuestSerializer, AIGeneratedUserQuestSerializer


class ChatMemberSerializer(serializers.ModelSerializer):
    """A serializer of user instances for chat information."""
    usermeta = UserMetaSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['username', 'usermeta']


class MessageSerializer(serializers.ModelSerializer):
    """A serializer of message instances."""
    sender = ChatMemberSerializer(read_only=True)
    # Serialize message_type as its human-readable version, not its shortened database version
    message_type = serializers.CharField(source="get_message_type_display")
    quest = QuestSerializer(read_only=True)
    submitted_quest = SubmittedQuestSerializer(read_only=True)
    ai_generated_user_quest = AIGeneratedUserQuestSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ['m_id', 'sender', 'chat_id', 'time_sent', 'content', 'quest', 'message_type', 'submitted_quest', 'ai_generated_user_quest', 'share_purpose', 'reflection']


class ChatSerializer(serializers.ModelSerializer):
    """A serializer of chat instances, containing member information."""
    members = ChatMemberSerializer(many=True, read_only=True)
    admins = serializers.SerializerMethodField()
    profile_picture = serializers.SerializerMethodField()

    class Meta:
        model = Chat
        fields = ['chat_id', 'name', 'members', 'admins', 'profile_picture']

    def get_admins(self, obj):
        return list(obj.admins.values_list("username", flat=True))

    def get_profile_picture(self, obj):
        request = self.context.get("request")
        if obj.profile_picture and request:
            return request.build_absolute_uri(obj.profile_picture.url)
        if obj.profile_picture:
            return obj.profile_picture.url
        return None

class ChatAccessHistorySerializer(serializers.ModelSerializer):
    """A serializer of ChatAccessHistory instances."""
    class Meta:
        model = ChatAccessHistory
        fields = ['chat', 'last_access_time']
