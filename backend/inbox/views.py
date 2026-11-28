"""Routes for the Message API."""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from notifications.expo import send_push_to_user

from journeys.models import Quest, SubmittedQuest, AIGeneratedUserQuest
from users.models import AIGeneratedUserQuestLog

from .serializers import ChatSerializer, MessageSerializer, ChatAccessHistorySerializer
from .models import Chat, Message, ChatAccessHistory

# Utility to centralize admin permission checks for chat updates
def _user_is_chat_admin(chat, user):
    return chat.admins.filter(pk=user.pk).exists() or user.username == "thriveapp"

# Set the user model to the one specified in settings
User = get_user_model()


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def leave_chat(request, chat_id):
    """Removes a user from the given chat with id <chat_id>. Responds with the
    chat from which the member was removed.
    
    The input for the request is sent implicitly in the URI for the view. If the
    chat contains only one member when the group chat is removed, then it is
    erased entirely.
    """
    user = request.user
    name = User.get_username(user)
    # History and membership must commit together; a denied or failed leave must
    # not leave a false "has left" entry. Serialize concurrent leave operations.
    with transaction.atomic():
        chat = get_object_or_404(Chat.objects.select_for_update(), chat_id=chat_id)
        if user not in chat.members.all():
            # An authenticated non-member is forbidden, matching the message-read endpoint.
            return Response({"detail": "You are not a member of this chat."},
                            status=status.HTTP_403_FORBIDDEN)
        is_admin = chat.admins.filter(pk=user.pk).exists()
        other_member_count = chat.members.exclude(pk=user.pk).count()
        if is_admin and chat.admins.count() == 1 and other_member_count > 0:
            return Response(
                {"details": "Promote another admin before leaving the chat."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        deleted = ChatSerializer(instance=chat, context={"request": request}).data
        # Record the successful operation directly, without invoking the message
        # endpoint and sending an additional push. Deleted chats need no history.
        left_message = f"{name} has left the chat."
        # The App Store build (1.4) posts this same system message itself just before leaving, and
        # sending it already pushed it to everyone. So skip our message and our push if it's there,
        # or that app's users would leave two of each.
        already_posted = Message.objects.filter(
            chat_id=chat, sender=user, content=left_message, message_type=Message.MessageType.SYSTEM,
            time_sent__gte=timezone.now() - timedelta(minutes=2),
        ).exists()
        if other_member_count >= 2 and not already_posted:
            Message.objects.create(chat_id=chat, sender=user, content=left_message,
                                   message_type=Message.MessageType.SYSTEM)
        chat.members.remove(user)
        chat.admins.remove(user)
        # Snapshot before deletion clears the UUID and membership relationships.
        recipients = [] if already_posted else list(chat.members.exclude(username=name))
        routing_data = {"type": "chat_member_left", "chat_id": str(chat.chat_id)}
        if chat.members.count() < 2:
            chat.delete()

    # Send the membership push once after the operation has completed successfully.
    for member in recipients:
        send_push_to_user(member, None, f"{name} has left the chat", data=routing_data)
    return Response(deleted)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_member(request, chat_id):
    """Adds a member to the specified chat and responds with the status of the
    request.

    If the specified user or chat does not exist, or if the requesting user is
    not part of the chat, then this method responds with failure status.
    """
    user = request.user
    name = User.get_username(user)
    new_member_username = request.data.get("username", None)

    if new_member_username is None:
        return Response({"details": "No user specified."},
                        status=400)

    try:
        chat = Chat.objects.get(chat_id=chat_id)
    except Chat.DoesNotExist:
        return Response({"details": "No such chat exists with that id."},
                        status=400)

    try:
        new_member = User.objects.get(username=new_member_username)
    except User.DoesNotExist:
        return Response({"details": "No such user exists with that username."},
                        status=400)

    if user not in chat.members.all():
        return Response({"details": "You are not a member of this chat, so you"
                                  + " cannot modify anything about this chat."},
                        status=400)

    if user not in chat.admins.all() and user.username != "thriveapp":
        return Response({"details": "Only chat admins can add members."}, status=status.HTTP_403_FORBIDDEN)

    chat.members.add(new_member)
    chat.save()

    # Include the chat UUID so notification taps can resolve current membership.
    # Notify all members of the chat about the new member addition
    for member in chat.members.all().exclude(username=name):
        send_push_to_user(member, None,
                            f"{name} has added {new_member_username} to the chat",
                            data={"type": "chat_member_added", "chat_id": str(chat.chat_id)})

    return Response({"details": f"{new_member_username} has been added "
                              + f"successfully to {chat.name}."})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_chat_profile_picture(request, chat_id):
    """Upload or replace the profile picture for a chat. Admins only."""
    chat = get_object_or_404(Chat, chat_id=chat_id)

    if request.user not in chat.members.all():
        return Response({"details": "You are not a member of this chat."},
                        status=status.HTTP_403_FORBIDDEN)

    if not _user_is_chat_admin(chat, request.user):
        return Response({"details": "Only chat admins can change the chat photo."},
                        status=status.HTTP_403_FORBIDDEN)

    if 'profile_picture' not in request.FILES:
        return Response({"details": "No image uploaded."}, status=status.HTTP_400_BAD_REQUEST)

    if chat.profile_picture:
        chat.profile_picture.delete(save=False)

    chat.profile_picture = request.FILES['profile_picture']
    chat.save()

    serialized = ChatSerializer(instance=chat, context={"request": request}).data
    return Response({"details": "Profile picture updated.", "chat": serialized}, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_chat_profile_picture(request, chat_id):
    """Remove the profile picture for a chat so it falls back to defaults. Admins only."""
    chat = get_object_or_404(Chat, chat_id=chat_id)

    if request.user not in chat.members.all():
        return Response({"details": "You are not a member of this chat."},
                        status=status.HTTP_403_FORBIDDEN)

    if not _user_is_chat_admin(chat, request.user):
        return Response({"details": "Only chat admins can change the chat photo."},
                        status=status.HTTP_403_FORBIDDEN)

    if chat.profile_picture:
        chat.profile_picture.delete(save=False)
        chat.profile_picture = None
        chat.save()

    serialized = ChatSerializer(instance=chat, context={"request": request}).data
    return Response({"details": "Profile picture removed.", "chat": serialized}, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_chat(request):
    """Creates a new group chat with the user as member.

    The request should include the following:
        - A list <members> of the users that are to be added to the
        chat simultaneously. Each entry must contain the username of the member
        to be added.

    The view responds with the created chat instance.
    """
    # Need to take care of the race condition were a person creates a group chat
    # with only themselves. Then, there is only one member on the chat and the
    # two member contraint is violated. Maybe this constraint is really not
    # necessary, or should be enforced more strongly.
    members = request.data.get("members")
    chat_name = request.data.get("name")
    user = request.user
    name = User.get_username(user)

    # Create chat and add the requesting user to it
    new_chat = Chat.objects.create(name=chat_name)
    new_chat.members.add(user)
    new_chat.admins.add(user)
    for member in members:
        new_chat.members.add(User.objects.get(username=member["username"]))

    new_chat.save()

    # Include the chat UUID so notification taps can resolve current membership.
    # Notify all members of the chat about the new chat creation
    for member in new_chat.members.all().exclude(username=name):
        send_push_to_user(member, None,
                            f"{name} has added you to a new chat: {new_chat.name}.",
                            data={"type": "chat_created", "chat_id": str(new_chat.chat_id)})

    result = ChatSerializer(instance=new_chat, context={"request": request}).data
    return Response(result)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_chat(request, chat_id):
    """Deletes a given chat."""
    chat = Chat.objects.get(chat_id=chat_id)
    chat_name = chat.name

    if request.user not in chat.members.all():
        return Response({"details": "You are not a member of this chat."},
                       status=400)

    if request.user not in chat.admins.all() and request.user.username != "thriveapp":
        return Response({"details": "Only chat admins can delete the chat."},
                        status=status.HTTP_403_FORBIDDEN)

    chat.delete()

    return Response({"details": f"Chat {chat_name} successfully deleted."})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_messages(request, chat_id):
    """Responds to the user with the all the messages of the chat they specify.

    The request should contain the following:
        - A parameter <chat_id> that is the id of the chat from which we want
        to get the messages from
    """
    # Saved notifications do not grant access after removal from a conversation.
    chat = get_object_or_404(Chat, chat_id=chat_id)
    if not chat.members.filter(pk=request.user.pk).exists():
        return Response({"detail": "You are not a member of this chat."},
                        status=status.HTTP_403_FORBIDDEN)
    chat_messages = Message.objects.filter(chat_id=chat)

    # Serialize all the given messages as needed
    response = {
        "messages": MessageSerializer(chat_messages, many=True).data
    }

    # Wrap array into response and return it
    return Response(response)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_num_unread_messages(request, chat_id):
    """Get the number of unread messages in the given chat.

    The request should contain the following:
        - A parameter <chat_id> that is the id of the chat from which we want
        to get the messages from
    """
    # Grab the messages that aren't sent by the user
    chat_messages = Message.objects.filter(chat_id=chat_id).exclude(sender=request.user)

    chat_access_history = ChatAccessHistory.objects.filter(chat_id=chat_id, user=request.user)

    # If user has never accessed the chat, then all messages are unread
    if chat_access_history.count() == 0:
        response = {
            "num_unread_messages": chat_messages.count()
        }
        return Response(response)
    # Otherwise, user has accessed the chat, so retrieve the record
    chat_access_history = chat_access_history.first()

    num_unread_messages = 0
    for message in chat_messages:
        if message.time_sent > chat_access_history.last_access_time:
            num_unread_messages += 1

    response = {
        "num_unread_messages": num_unread_messages
    }
    return Response(response)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_messages_by_time_interval(request):
    """Responds to the user with the the messages of the chat they specify from
    a specific timestamp to the to another.

    The request should contain the following:
        - A parameter <chat_id> that is the id of the chat from which we want
        to get the messages from
        - A parameter <from> that is the earliest timestamp from which to get
        the message
        - A parameter <to> that is the latest timestamp from which to get the
        message
    """
    cid = request.query_params.get("chat_id")
    from_time = request.query_params.get("from")
    to_time = request.query_params.get("to")

    # From the Messages model, chose all messages that have the given Chat ID
    # and whose timestamp is between the requested times
    chat_messages = Message.objects.filter(chat_id=cid)

    # From these messages, choose those whose creation timestamps are within
    # the interval
    within_interval = chat_messages.filter(
        timestamp__lte=from_time,
        timestamp__gte=to_time
    )

    # Serialize all the given messages as needed
    response = {
        "messages": MessageSerializer(within_interval, many=True).data
    }

    # Wrap array into response and return it
    return Response(response)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_most_recent_message_time(request, chat_id):
    try:
        messages = Message.objects.filter(chat_id=chat_id)
        if messages.count() == 1:
            latest_message_time = -1
        else:
            latest_message_time = messages.latest('time_sent')
    except Message.DoesNotExist:
        return Response({"details": "No messages found for this chat"},
                       status=404)
    if latest_message_time == -1:
        iso_format_time = -1
    else:
        iso_format_time = latest_message_time.time_sent.isoformat()
    return Response({
        'chat_id': chat_id,
        'latest_message_time': iso_format_time
    })
  

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_chats(request):
    """Responds to the user with all the chats that they are a member of."""
    # get chats from user using the related objects reference
    all_chats = request.user.chat_set.all()

    result = ChatSerializer(all_chats, many=True, context={"request": request})
    return Response(result.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_chat_last_access_times(request):
    """Get the datetimes of the user's last access for each of their chats."""
    chats = request.user.chat_set.all()
    result = []
    for chat in chats:
        chat_access_history = ChatAccessHistory.objects.filter(user=request.user, chat=chat).first()
        if chat_access_history is None:
            continue
        serializer = ChatAccessHistorySerializer(chat_access_history)
        result.append(serializer.data)
    return Response(result)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_all_chat_metadata(request):
    """Gets the latest message time and unread message count for all of the user's chats.
    """
    chats = request.user.chat_set.all()
    user = request.user
    result = {}

    for chat in chats:
        chat_id = chat.chat_id
        latest_message_time = -1
        num_unread_messages = 0

        # Get the latest message time
        messages = Message.objects.filter(chat_id=chat_id)
        if not messages.exists():
            latest_message_time = -1
        else:
            latest_message = messages.latest('time_sent')
            latest_message_time = latest_message.time_sent.isoformat()

        # Get number of unread messages
        chat_messages = messages.exclude(sender=user)
        chat_access_history = ChatAccessHistory.objects.filter(chat_id=chat_id, user=user).first()
        if chat_access_history is None:
            num_unread_messages = chat_messages.count()
        else:
            num_unread_messages = chat_messages.filter(
                time_sent__gt=chat_access_history.last_access_time
            ).count()
        
        result[str(chat_id)] = {
            "latest_message_time": latest_message_time,
            "num_unread_messages": num_unread_messages
        }

    return Response(result)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_chat_last_access_time(request):
    """Set the datetime of the user's last access of the given chat to server's local time.
    If no record exists, create a new record. If a record already exists, update the record."""
    chat_id = request.data['chat_id']

    chat = Chat.objects.filter(chat_id=chat_id).first()

    chat_access_history = ChatAccessHistory.objects.filter(user=request.user, chat=chat).first()
    if chat_access_history is None:
        chat_access_history = ChatAccessHistory.objects.create(user=request.user, chat=chat)
    else:
        chat_access_history.last_access_time = timezone.now()

    chat_access_history.save()

    serializer = ChatAccessHistorySerializer(instance=chat_access_history)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_message(request):
    """Sends a message to the specified group chat, responds whether the message
    has been sent succesfully.

    The request should contain the following:
        - A <content: string> text parameter that contains the content for the messsage
        - A <chat_id: int> parameter containing the id of the chat we are posting the
        message toward
        - <message_type: Optional[string]> A string that indicates what the message type is. Possible values are:
            - "regular" for regular messages
            - "system" for special messages in response to certain user actions (e.g. leaving a chatroom)
            - "share quest" for special messages sent when sharing quests with friends

    The user must be authorized to send this message. They must be a member of
    the chat where they are sending this message.
    """
    response = {"details": "Message sent successfully."}
    status = 201

    try:
        message_content = request.data["content"]
        chat_id = request.data["chat_id"]
        quest_id = request.data.get("quest_id")
        quest_source = request.data.get("quest_source")
        share_purpose = request.data.get("share_purpose", "")
        reflection = request.data.get("reflection", "")

        sender = request.user
        chat = Chat.objects.get(chat_id=chat_id)
        

        message_type = request.data.get("message_type")

        found_message_type = False

        if message_type is None:
            message_type = Message.MessageType.REGULAR
            found_message_type = True
        else:
            for message_type_value, human_readable_type in Message.MessageType.choices:
                if message_type.lower() in (message_type_value.lower(), human_readable_type.lower()):
                    message_type = message_type_value
                    found_message_type = True
                    break

        if not found_message_type:
            response = {
                "error": f"Unexpected message type given: {message_type}. "
                         f"Correct message types are: {[choice[1] for choice in Message.MessageType.choices]}"
            }

            status = 400  # Bad request
            return Response(data=response, status=status)

        if not isinstance(share_purpose, str) or share_purpose not in ("", "invite", "share"):
            return Response({"error": "share_purpose must be invite or share."}, status=400)
        if share_purpose and (quest_id is None or not quest_source):
            return Response({"error": "Quest sharing requires a quest and quest source."}, status=400)
        # Reject explicit AI share identifiers even when the newer share metadata is absent.
        # Quest IDs are table-local, so don't infer quest type from the numeric ID alone.
        if quest_id is not None and message_type == Message.MessageType.SHARE_AI_GENERATED_QUEST:
            return Response({"error": "AI quests are personal and cannot be shared."}, status=400)
        if quest_source == "ai_generated":
            return Response({"error": "AI quests are personal and cannot be shared."}, status=400)
        if share_purpose:
            if not isinstance(quest_source, str) or quest_source not in ("built_in", "submitted", "ai_generated"):
                return Response({"error": "Unknown quest source."}, status=400)
            if quest_source == "ai_generated":
                return Response({"error": "AI quests are personal and cannot be shared."}, status=400)
            if not isinstance(message_content, str) or not message_content.strip() or len(message_content) > 500:
                return Response({"error": "Quest share messages must contain 1 to 500 characters."}, status=400)
            if not isinstance(reflection, str) or len(reflection) > 5000:
                return Response({"error": "Reflection must be a string of at most 5000 characters."}, status=400)
            message_type = {
                "built_in": Message.MessageType.SHARE_QUEST,
                "submitted": Message.MessageType.SHARE_SUBMITTED_QUEST,
                "ai_generated": Message.MessageType.SHARE_AI_GENERATED_QUEST,
            }[quest_source]
        
        quest = None
        submitted_quest = None
        ai_generated_user_quest = None
        
        if quest_id is not None:
            if quest_source == "submitted" or (not quest_source and message_type == "SSQ"):
                submitted_quest = SubmittedQuest.objects.get(id=quest_id)
            elif quest_source == "ai_generated" or (not quest_source and message_type == "SAQ"):
                ai_generated_user_quest = AIGeneratedUserQuest.objects.get(id=quest_id)
            elif quest_source in (None, "built_in"):
                quest = Quest.objects.get(id=quest_id)
            else:
                return Response({"error": "Unknown quest source."}, status=400)
        if sender not in chat.members.all() and sender.username != "thriveapp":
            # User is not authorized to send a message to this chat
            response = {
                "details": "Sender is not a member of this chat."
            }

            status = 403  # Authenticated, but not authorized to send to this chat.
        else:
            # Add new message record to the database
            Message.objects.create(
                chat_id=chat,
                sender=sender,
                content=message_content,
                message_type=message_type,
                quest=quest,
                submitted_quest = submitted_quest,
                ai_generated_user_quest=ai_generated_user_quest,
                share_purpose=share_purpose,
                reflection=reflection if share_purpose == "share" else ""
            )

            # Suppress only explicitly silent system entries accompanying membership pushes.
            # Older clients and normal/shared-quest messages retain their notification behavior.
            silent_system = (message_type == Message.MessageType.SYSTEM
                             and request.data.get("notify_members") is False)
            recipients = [] if silent_system else chat.members.all().exclude(username=sender.username)
            for user in recipients:
                # Include tap routing for regular, system, and shared-quest messages.
                # UUIDs must be strings in the JSON push payload.
                send_push_to_user(user, None,
                                    sender.username
                                    + ":\n"
                                    + message_content,
                                    data={"type": "chat_message", "chat_id": str(chat.chat_id)})

    except Exception as exception:
        # Bad request received
        response = {
            "details": "Could not send this message. Make sure you provide the"
                        + " id of the chat you are messaging and the content"
                        + " of the message. Also, make sure that you are a"
                        + " member of this chat. ",
            "error_message": f"{exception}"
        }
        status = 400

    return Response(response, status=status)



@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_quest_message(request):
    """Sends a quest message to the specified group chat, responds whether the
    message has been successfully sent or not.

    * The request should contain the following:
        - A <quest_id> (int) parameter that contains the id of the quest the user wants
          to share
        - A <response> (str) parameter that indicates whether or not the user
          wants to share their response with the quest, share if this parameter is given
        - A <chat_id> (int) parameter containing the id of the chat we are posting the
          message toward

    * User Requirements:
        - The user must be authorized to send this message, the user also must be in
          the groupchat to send this message.

    This will create a message template based on the <share_response> parameter and add 
    it to the Message model, with quest_id set to the <quest_id> parameter, chat_id
    set to the <chat_id> paramter, and sender as the user that sent the request
    """
    response = {"details": "Message sent successfully."}
    status = 201

    try: 

        chat_id = request.data["chat_id"]
    
        chat = Chat.objects.get(chat_id=chat_id)


        # Case if the user is not a member of this chat and not a superuser

        if request.user not in chat.members.all() and request.user.username != "thriveapp":
            response = {
                "details": "Message could not be sent as the user is not apart of this chat," +
                            " and not a superuser"
            }

            status = 403

            return Response(response, status=status)


        # Case if the user is a member of the the chat or a superuser

        quest_id = request.data["quest_id"]
        share_response = request.data.get("response")

        name = User.get_username(request.user)

        quest = Quest.objects.get(id=quest_id)

        message_template = f"{name} has successfully completed {quest}!"

        if share_response != None:
            message_template += f"\n\n{name}'s response was: \n{share_response}"


        Message.objects.create(
                chat_id=chat,
                sender=request.user,
                content=message_template,
                quest=quest
            )
        
        for user in chat.members.all().exclude(username=name):
                # Open the conversation containing the shared quest when this push is tapped.
                send_push_to_user(user, None,
                                    name
                                    + ":\n\n"
                                    + message_template,
                                    data={"type": "chat_message", "chat_id": str(chat.chat_id)})

    except Exception as exception:
        response = {
            "details": "Could not send this message. Make sure you provide the"
                        + " id of the chat you are messaging and the content"
                        + " of the message. Also, make sure that you are a"
                        + " member of this chat. ",
            "error_message": f"{exception}"
        }

    return Response(response, status=status)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_submitted_quest_message(request):
    """Sends a quest message to the specified group chat, responds whether the
    message has been successfully sent or not.

    * The request should contain the following:
        - A <quest_id> (int) parameter that contains the id of the quest the user wants
          to share
        - A <response> (str) parameter that indicates whether or not the user
          wants to share their response with the quest, share if this parameter is given
        - A <chat_id> (int) parameter containing the id of the chat we are posting the
          message toward

    * User Requirements:
        - The user must be authorized to send this message, the user also must be in
          the groupchat to send this message.

    This will create a message template based on the <share_response> parameter and add 
    it to the Message model, with quest_id set to the <quest_id> parameter, chat_id
    set to the <chat_id> paramter, and sender as the user that sent the request
    """
    response = {"details": "Message sent successfully."}
    status = 201

    try: 

        chat_id = request.data["chat_id"]
    
        chat = Chat.objects.get(chat_id=chat_id)


        # Case if the user is not a member of this chat and not a superuser

        if request.user not in chat.members.all() and request.user.username != "thriveapp":
            response = {
                "details": "Message could not be sent as the user is not apart of this chat," +
                            " and not a superuser"
            }

            status = 403

            return Response(response, status=status)


        # Case if the user is a member of the the chat or a superuser

        quest_id = request.data["quest_id"]
        share_response = request.data.get("response")

        name = User.get_username(request.user)
        
        submitted_quest = SubmittedQuest.objects.get(id=quest_id)

        message_template = f"{name} has successfully completed {submitted_quest}!"

        if share_response != None:
            message_template += f"\n\n{name}'s response was: \n{share_response}"


        Message.objects.create(
                chat_id=chat,
                sender=request.user,
                content=message_template,
                submitted_quest=submitted_quest
            )
        
        for user in chat.members.all().exclude(username=name):
                # User-created quests use the same chat routing contract as normal messages.
                send_push_to_user(user, None,
                                    name
                                    + ":\n\n"
                                    + message_template,
                                    data={"type": "chat_message", "chat_id": str(chat.chat_id)})

    except Exception as exception:
        response = {
            "details": "Could not send this message. Make sure you provide the"
                        + " id of the chat you are messaging and the content"
                        + " of the message. Also, make sure that you are a"
                        + " member of this chat. ",
            "error_message": f"{exception}"
        }

    return Response(response, status=status)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_ai_generated_user_quest_message(request):
    """Reject the retired AI quest share/completion route.

    This endpoint's old payload could mean either "share this personal quest" or
    "announce that I completed it", so the server cannot safely infer intent.
    Completion notices now use the dedicated completion route below.
    """
    return Response({"error": "AI quest messages are no longer accepted on this endpoint."}, status=400)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_ai_generated_user_quest_completion_message(request):
    """Posts a generic "completed a personal AI quest" notice to a group chat.

    * The request should contain:
        - A <quest_id> (int) parameter: the id of the sender's AI generated user quest
        - A <chat_id> (uuid) parameter: the chat the notice is posted to

    * Requirements:
        - The user must be a member of the chat (or the thriveapp superuser).
        - The quest must belong to the user and the user must have completed it.

    AI quests are personal, so the message is text only: it does not name the quest,
    does not attach it, and never carries the user's response.
    """
    try:
        chat = Chat.objects.filter(chat_id=request.data.get("chat_id")).first()
    except (ValueError, ValidationError):
        chat = None
    if chat is None:
        return Response({"error": "Chat not found."}, status=404)

    # Case if the user is not a member of this chat and not a superuser
    if request.user not in chat.members.all() and request.user.username != "thriveapp":
        return Response({
            "details": "Message could not be sent as the user is not apart of this chat," +
                       " and not a superuser"
        }, status=403)

    # Completion notices never carry response text or share metadata to a chat.
    if request.data.get("response") is not None:
        return Response({"error": "AI quest responses are personal and cannot be shared."}, status=400)
    if request.data.get("share_purpose") or request.data.get("quest_source") or "content" in request.data:
        return Response({"error": "AI quests are personal and cannot be shared."}, status=400)

    try:
        quest = AIGeneratedUserQuest.objects.filter(id=request.data.get("quest_id")).first()
    except (TypeError, ValueError):
        quest = None
    # Answer "not found" for another user's quest too, so the route can't probe other users' quests.
    if quest is None or quest.user_name != request.user.username:
        return Response({"error": "Quest not found."}, status=404)
    if not AIGeneratedUserQuestLog.objects.filter(user=request.user, quest=quest).exists():
        return Response({"error": "You can only announce AI quests you have completed."}, status=400)

    name = User.get_username(request.user)
    message_template = f"{name} completed a personal AI quest!"
    Message.objects.create(chat_id=chat, sender=request.user, content=message_template)

    for user in chat.members.all().exclude(username=name):
        send_push_to_user(user, None, name + ":\n\n" + message_template,
                          data={"type": "chat_message", "chat_id": str(chat.chat_id)})

    return Response({"details": "Message sent successfully."}, status=201)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def rename_chat(request):
    try:
        user = request.user
        name = User.get_username(user)
        chat = Chat.objects.get(chat_id=request.data["chat_id"])
        
        if user not in chat.members.all() and user.username != "thriveapp":
            # check if user is in the chat
            response = {
                "details": "User is not a member of this chat."
            }
            return Response(response, status=400)

        if user not in chat.admins.all() and user.username != "thriveapp":
            return Response(
                {"details": "Only chat admins can rename the chat."},
                status=status.HTTP_403_FORBIDDEN,
            )
        
        chat.name = request.data["new_name"]
        chat.save()

        # Notify all members of the chat about the name change
        for member in chat.members.all().exclude(username=name):
            send_push_to_user(member, None,
                                f"{name} has renamed the chat to {chat.name}.")

        return Response({"details": "Chat name updated successfully."}, status=200)
    except Exception as e:
        response = {
            "datails": "Could not rename this chat.",
            "error_message": f"{e}"
        }
        return Response(response, status=400)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def remove_chat_member(request):
    try:
        user = request.user
        name = User.get_username(user)
        chat = Chat.objects.get(chat_id=request.data["chat_id"])

        if user not in chat.members.all() and user.username != "thriveapp":
            # check if user is in the chat
            response = {
                "details": "User is not a member of this chat."
            }
            return Response(response, status=400)

        if user not in chat.admins.all() and user.username != "thriveapp":
            return Response(
                {"details": "Only chat admins can remove members."},
                status=status.HTTP_403_FORBIDDEN,
            )
        
        to_remove = User.objects.get(username=request.data["to_remove"])

        if to_remove == user:
            return Response(
                {"details": "Use the leave chat option to remove yourself."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        chat.members.remove(to_remove)
        chat.admins.remove(to_remove)

        # Snapshot recipients and routing before deletion clears the chat UUID and relations.
        recipients = list(chat.members.exclude(username=name))
        routing_data = {"type": "chat_member_removed", "chat_id": str(chat.chat_id)}

        # Delete chat if there is only 1 member left
        if chat.members.all().count() < 2:
            chat.delete()

        # Notify all members of the chat about the member removal
        for member in recipients:
            send_push_to_user(member, None,
                                f"{name} has removed {to_remove.username} from the chat.",
                                data=routing_data)

        return Response({"details": "Member removed successfully."}, status=200)
    except Exception as e:
        response = {
            "datails": "Could not remove this member.",
            "error_message": f"{e}"
        }
        return Response(response, status=400)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def promote_chat_admin(request, chat_id):
    chat = get_object_or_404(Chat, chat_id=chat_id)
    acting_user = request.user
    target_username = request.data.get("username")

    if target_username is None:
        return Response({"details": "No user specified."}, status=status.HTTP_400_BAD_REQUEST)

    if acting_user not in chat.members.all() and acting_user.username != "thriveapp":
        return Response({"details": "You are not a member of this chat."}, status=status.HTTP_400_BAD_REQUEST)

    if acting_user not in chat.admins.all() and acting_user.username != "thriveapp":
        return Response({"details": "Only chat admins can promote members."}, status=status.HTTP_403_FORBIDDEN)

    try:
        target_user = chat.members.get(username=target_username)
    except User.DoesNotExist:
        return Response({"details": "User is not a member of this chat."}, status=status.HTTP_400_BAD_REQUEST)

    if chat.admins.filter(pk=target_user.pk).exists():
        return Response({"details": f"{target_username} is already an admin."}, status=status.HTTP_200_OK)

    chat.admins.add(target_user)
    chat.save()

    name = User.get_username(acting_user)
    for member in chat.members.exclude(username=name):
        send_push_to_user(member, None, f"{name} made {target_username} an admin.")

    return Response({"details": f"{target_username} is now an admin."}, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def demote_chat_admin(request, chat_id):
    chat = get_object_or_404(Chat, chat_id=chat_id)
    acting_user = request.user
    target_username = request.data.get("username")

    if target_username is None:
        return Response({"details": "No user specified."}, status=status.HTTP_400_BAD_REQUEST)

    if acting_user not in chat.members.all() and acting_user.username != "thriveapp":
        return Response({"details": "You are not a member of this chat."}, status=status.HTTP_400_BAD_REQUEST)

    if acting_user not in chat.admins.all() and acting_user.username != "thriveapp":
        return Response({"details": "Only chat admins can demote admins."}, status=status.HTTP_403_FORBIDDEN)

    try:
        target_user = chat.members.get(username=target_username)
    except User.DoesNotExist:
        return Response({"details": "User is not a member of this chat."}, status=status.HTTP_400_BAD_REQUEST)

    if target_user not in chat.admins.all():
        return Response({"details": "User is not an admin."}, status=status.HTTP_400_BAD_REQUEST)

    is_last_admin = chat.admins.count() == 1
    if is_last_admin and acting_user.username != "thriveapp":
        return Response({"details": "At least one admin is required for the chat."}, status=status.HTTP_400_BAD_REQUEST)
    if is_last_admin and target_user == acting_user and acting_user.username != "thriveapp":
        return Response({"details": "You cannot demote yourself as the last admin."}, status=status.HTTP_400_BAD_REQUEST)

    chat.admins.remove(target_user)
    chat.save()

    name = User.get_username(acting_user)
    for member in chat.members.exclude(username=name):
        send_push_to_user(member, None, f"{name} removed {target_username} as an admin.")

    return Response({"details": f"{target_username} is no longer an admin."}, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def clear_chat(request, chat_id):
    chat = get_object_or_404(Chat, chat_id=chat_id)
    user = request.user

    if user not in chat.members.all() and user.username != "thriveapp":
        return Response({"details": "You are not a member of this chat."}, status=status.HTTP_400_BAD_REQUEST)

    if user not in chat.admins.all() and user.username != "thriveapp":
        return Response({"details": "Only chat admins can clear chat history."}, status=status.HTTP_403_FORBIDDEN)

    Message.objects.filter(chat_id=chat).delete()
    ChatAccessHistory.objects.filter(chat=chat).delete()

    actor_name = User.get_username(user)
    for member in chat.members.exclude(username=actor_name):
        send_push_to_user(member, None, f"{actor_name} cleared the chat history.")

    return Response(status=status.HTTP_204_NO_CONTENT)
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_chat_members(request, chat_id):
    """Get the members of a chat."""
    try:
        chat = Chat.objects.get(chat_id=chat_id)
        members = chat.members.all()
        user = request.user

        if user not in members and user.username != "thriveapp":
            return Response({"details": "You are not a member of this chat."}, status=401)

        member_details = [
            {
                "username": member.username,
                "is_admin": chat.admins.filter(pk=member.pk).exists(),
            }
            for member in members
        ]
        return Response({"members": member_details}, status=200)
    
    except Exception as e:
        return Response({"details": "Chat not found."}, status=404)
