from django.conf import settings
from django.db import models


class PushToken(models.Model):

    # user: associates token with registered user
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="expo_push_tokens",
    )

    # Stores the Expo push token.
    token = models.CharField(
        max_length=255,
        unique=True,
    )

    platform = models.CharField(
        max_length=10,
        choices=[
            ("ios", "iOS"),
            ("android", "Android"),
        ],
        blank=True,
    )

    active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
