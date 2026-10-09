from rest_framework import serializers
from .models import SurveyFeedback

# The serializer for how an instance of SurveyFeedback is stored
class SurveyFeedbackSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurveyFeedback
        fields = ['id', 'user', 'survey', 'survey_question', 'survey_answer', 'submit_time']