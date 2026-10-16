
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

    # creates a new DB record if token doesnt exist
    # if token exists, update the record to associate it with the current registered user and mark it as active
    push_token, created = PushToken.objects.update_or_create(
        token=token,
        defaults={
            "user": request.user,
            "active": True
        }
    )

    return Response(
        {"message": "Push token registered successfully."},
        status=(
            status.HTTP_201_CREATED
            if created
            else status.HTTP_200_OK
        )
    )


@api_view(["DELETE"])
@permission_classes([IsAuthenticated]) # requires user to be authenticated
def unregister_push_token(request):
    serializer = PushTokenSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    token = serializer.validated_data["expo_token"]

    # only remove the specified push token if it belongs to the authenticated user
    PushToken.objects.filter(
        user=request.user,
        token=token
    ).delete()

    return Response(status=status.HTTP_204_NO_CONTENT)
