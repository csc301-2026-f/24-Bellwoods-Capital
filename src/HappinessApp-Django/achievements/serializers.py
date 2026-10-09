from django.core.exceptions import ObjectDoesNotExist
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework import serializers


class AchievementSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=64)
    description = serializers.CharField(max_length=64)
    progress = serializers.IntegerField()
    threshold = serializers.IntegerField()
