import re

from rest_framework import serializers

from .models import PushToken


EXPO_TOKEN_PATTERN = re.compile(r"(?:ExpoPushToken|ExponentPushToken)\[[^\[\]]+\]")


class PushTokenSerializer(serializers.Serializer):
    # using expo_token rather than token because existing React Native frontend
    # already sends requests containing an expo_token field.
    expo_token = serializers.CharField(max_length=255)
    platform = serializers.ChoiceField(
        choices=PushToken._meta.get_field("platform").choices,
        required=False,
    )

    def validate_expo_token(self, value):
        if not EXPO_TOKEN_PATTERN.fullmatch(value):
            raise serializers.ValidationError(
                "Invalid Expo push token format."
            )

        return value
