"""Routes for the Message API."""

from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from notifications.expo import send_push_message

from journeys.models import Quest, SubmittedQuest

from .serializers import ChatSerializer, MessageSerializer, ChatAccessHistorySerializer
from .models import Chat, Message, ChatAccessHistory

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
    uid = request.user.id
    user = User.objects.get(pk=uid)
    chat = Chat.objects.get(chat_id=chat_id)

    deleted = ChatSerializer(instance=chat).data
    chat.members.remove(user)

    # Delete chat if there is only 1 member left
    if chat.members.all().count() < 2:
        chat.delete()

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

    chat.members.add(new_member)
    chat.save()

    return Response({"details": f"{new_member_username} has been added "
                              + f"successfully to {chat.name}."})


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

    # Create chat and add the requesting user to it
    new_chat = Chat.objects.create(name=chat_name)
    new_chat.members.add(user)
    for member in members:
        new_chat.members.add(User.objects.get(username=member["username"]))

    new_chat.save()

    result = ChatSerializer(instance=new_chat).data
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
    # From the Messages model, chose all messages that have the given Chat ID
    chat_messages = Message.objects.filter(chat_id=chat_id)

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

    result = ChatSerializer(all_chats, many=True)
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

        sender = request.user
        chat = Chat.objects.get(chat_id=chat_id)
        

        message_type = request.data.get("message_type")

        found_message_type = False

        if message_type is None:
            message_type = Message.MessageType.REGULAR
            found_message_type = True
        else:
            for message_type_tuple in Message.MessageType.choices:
                print(f"Checking tuple: {Message.MessageType.choices}")
                human_readable_type = message_type_tuple[1]
                if message_type.lower() == human_readable_type.lower():
                    print(f"Found message type {message_type}, replacing with {message_type_tuple[0]}")
                    message_type = message_type_tuple[0]
                    found_message_type = True
                    break

        if not found_message_type:
            response = {
                "error": f"Unexpected message type given: {message_type}. "
                         f"Correct message types are: {[choice[1] for choice in Message.MessageType.choices]}"
            }

            status = 400  # Bad request
            return Response(data=response, status=status)
        if quest_id is None:
            quest = None
            submitted_quest = None
        else:
            quest = None
            submitted_quest = None
            if message_type == "SSQ":
                submitted_quest = SubmittedQuest.objects.get(id=quest_id)
            else:
                quest = Quest.objects.get(id=quest_id)
        if sender not in chat.members.all() and sender.username != "thriveapp":
            # User is not authorized to send a message to this chat
            response = {
                "details": "Sender is not a member of this chat."
            }

            status = 401
        else:
            # Add new message record to the database
            Message.objects.create(
                chat_id=chat,
                sender=sender,
                content=message_content,
                message_type=message_type,
                quest=quest,
                submitted_quest = submitted_quest
            )

            for user in chat.members.all().exclude(username=sender.username):
                if user.expo_token != "" and user.expo_token is not None:
                    send_push_message(user.expo_token, 
                                        sender.username 
                                        + ":\n" 
                                        + message_content)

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

            status = 401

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
                if user.expo_token != "" and user.expo_token is not None:
                    send_push_message(user.expo_token, 
                                        name 
                                        + ":\n\n" 
                                        + message_template)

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

            status = 401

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
                if user.expo_token != "" and user.expo_token is not None:
                    send_push_message(user.expo_token, 
                                        name 
                                        + ":\n\n" 
                                        + message_template)

    except Exception as exception:
        response = {
            "details": "Could not send this message. Make sure you provide the"
                        + " id of the chat you are messaging and the content"
                        + " of the message. Also, make sure that you are a"
                        + " member of this chat. ",
            "error_message": f"{exception}"
        }

    return Response(response, status=status)



@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def rename_chat(request, chat_id):
    """
    Renames a given chat to the 'name' provided in request.data.
    """
    try:
        chat = Chat.objects.get(chat_id=chat_id)
    except Chat.DoesNotExist:
        return Response({"details": "No such chat exists."}, status=404)

    if request.user not in chat.members.all():
        return Response({"details": "You are not a member of this chat."}, status=400)

    new_name = request.data.get('name')
    if not new_name:
        return Response({"details": "No new name provided."}, status=400)

    chat.name = new_name
    chat.save()

    return Response(ChatSerializer(chat).data, status=200)
