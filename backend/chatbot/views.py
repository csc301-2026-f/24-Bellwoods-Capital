from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from .serializers import MessageSerializer
from .models import Conversation, Message
from .services.clients import client

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def get_response(request):
    """ Get a chatbot response.
    Future TODOs: establish an mcp, pagination
    """
    serializer = MessageSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)
    
    conversation, created = Conversation.objects.get_or_create(user=request.user)
    Message.objects.create(
        conversation = conversation,
        role = serializer.validated_data['role'],
        content = serializer.validated_data['content'],
    )

    messages = MessageSerializer(conversation.messages.all(), many=True).data

    try:
        response = client.responses.create(
            prompt={
                "id": "pmpt_6896639ae19c81969ebca657b08d79b5049dd7ea18b65a02",
            },
            model="gpt-4.1-mini",
            input=messages,
        )
    except Exception as e:
        return Response({"error": str(e)}, status=500)

    Message.objects.create(
        conversation = conversation,
        role = "assistant",
        content = response.output_text,
    )

    return Response({"response": response.output_text}, status=200)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def clear_chat(request):
    """ Clear past messages in this user's chatbot convo.
    """
    try:
        conversation, created = Conversation.objects.get_or_create(user=request.user)
        conversation.messages.all().delete()
        return Response({"response": "success"}, status=204)
    except Exception as e:
        return Response({"error": str(e)}, status=400)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_history(request):
    """ Get all messages between user and chatbot.
    Future TODOs: pagination
    """
    messages = [{
        "role": "assistant",
        "content": (
            "Hello and welcome to Thrive! 😊 I'm here to help you make "
            "the most of your journey toward better well-being. "
            "Feel free to ask me anything about how to navigate the app, "
            "get inspired with new tasks, or build habits that stick. "
            "\n\nReady to get started? Let me know what you're interested in today! 🌟"
        ),
    }]
    conversation, created = Conversation.objects.get_or_create(user=request.user)
    messages.extend(MessageSerializer(conversation.messages.all(), many=True).data)
    return Response({"history": messages}, status=200)