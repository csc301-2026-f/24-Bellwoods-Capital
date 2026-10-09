from rest_framework import serializers
from .models import *

# Allows tags to be accepted through a REST API
from taggit.serializers import (TagListSerializerField,
                                TaggitSerializer)

class QuestSerializer(serializers.ModelSerializer):

    tags = TagListSerializerField()

    class Meta:
        model = Quest
        fields = ['id', 'name', 'description', 'media', 'survey_question', 'video', 'estimated_time', 'difficulty', 'tags', 'numeric_description', 'numeric_unit', 'instructions', 'explanation']

class SubmittedPlaylistQuestSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubmittedQuest
        fields = ['id', 'name', 'description', 'media', 'survey_question', 'estimated_time', 'difficulty', 'numeric_description', 'numeric_unit']

class JourneySerializer(TaggitSerializer, serializers.ModelSerializer):

    tags = TagListSerializerField()

    class Meta:
        model = Journey
        fields = ['id', 'name', 'description', 'quests', 'media', 'video', 'tags']


class SubmittedQuestSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubmittedQuest
        fields = '__all__'


class SubmittedJourneySerializer(serializers.ModelSerializer):
    submitted_quests = SubmittedQuestSerializer(many=True, read_only=True)

    class Meta:
        model = SubmittedJourney
        fields = ['id', 'name', 'description', 'submitted_quests', 'media', 'approved', "user_name", "email"]