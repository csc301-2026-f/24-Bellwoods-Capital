from rest_framework import serializers
from .models import *


# Serializer that defines how survey questions will be serialized
# into parsable forms, such as json objects
class SurveyQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurveyQuestion
        fields = ['id', 'question']


# Serializer that defines how Survey objects will be serialized
# into parsable forms, such as json objects
class SurveySerializer(serializers.ModelSerializer):

    class Meta:
        model = Survey
        fields = ['id', 'name', 'description', 'questions']

