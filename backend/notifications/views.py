from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import PushToken
from .serializers import PushTokenSerializer


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def register_push_token(request):
    serializer = PushTokenSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    token = serializer.validated_data["expo_token"]
    defaults = {"user": request.user, "active": True}
    if "platform" in serializer.validated_data:
        defaults["platform"] = serializer.validated_data["platform"]

    # A device may switch accounts or re-register after being deactivated.
    _, created = PushToken.objects.update_or_create(
        token=token,
        defaults=defaults,
    )

    return Response(
        {"message": "Push token registered successfully."},
        status=(
            status.HTTP_201_CREATED
            if created
            else status.HTTP_200_OK
        ),
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def unregister_push_token(request):
    serializer = PushTokenSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    token = serializer.validated_data["expo_token"]

    # Only deactivate a token owned by the authenticated user.
    PushToken.objects.filter(
        user=request.user,
        token=token,
    ).update(active=False, updated_at=timezone.now())

    return Response(status=status.HTTP_204_NO_CONTENT)
