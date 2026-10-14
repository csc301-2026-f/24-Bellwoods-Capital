from rest_framework import serializers
from .models import QuestFeedback, SubmittedQuestFeedback, AIGeneratedUserQuestFeedback


class FeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuestFeedback
        fields = ['id', 'answer', 'quest_rating', 'feeling_rating', "survey_answer", "submit_time", "numeric_field"]

class SubmittedFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubmittedQuestFeedback
        fields = ['id', 'answer', 'quest_rating', 'feeling_rating', "survey_answer", "submit_time", "numeric_field"]

class AIGeneratedUserQuestFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIGeneratedUserQuestFeedback
        fields = ['id', 'answer', 'quest_rating', 'feeling_rating', "survey_answer", "submit_time", "numeric_field"]
