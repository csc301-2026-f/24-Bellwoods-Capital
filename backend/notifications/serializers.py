import re
from rest_framework import serializers


class PushTokenSerializer(serializers.Serializer):
    # using expo_token rather than token because existing React Native frontend
    # already sends requests containing an expo_token field.
    expo_token = serializers.CharField(max_length=255)

    def validate_expo_token(self, value):
        pattern = r"(?:ExpoPushToken|ExponentPushToken)\[[^\[\]]+\]"

        if not re.fullmatch(pattern, value):
            raise serializers.ValidationError(
                "Invalid Expo push token format."
            )

        return value