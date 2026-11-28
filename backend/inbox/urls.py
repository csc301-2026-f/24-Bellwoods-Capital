"""The Message API for group chat communication between users.

    - <server url>/api/messages/chats - points to the GET view that returns all
    the chats of the user that requests it. It requires token authentication to
    identify the user

    - <server url>/api/messages/leave/<int:chat_id> - points to the DELETE view
    that removes a user from the chat with id <chat_id>. Again, this view
    requires token authentication to identify the user. No request body is
    needed for this API call.

    - <server url>/api/messages/create-chat - points to the PUT view that
    creates a chat with the authenticated user as member. It requires token
    authentication to identify the user. The request body should be formatted as
    follows:

        {
            "members": [
                {"username": <username of 1st member>},
                {"username": <username of 2nd member>},
                ...,
                {"username": <username of nth member>}
            ]
        }

    - <server url>/api/messages/all/<int:chat_id>  - points to the GET view that
    returns all the messages on the chat with id <chat_id>. This view requires
    token authentication to identify the user. No request body is needed for
    this API call.

    - <server url>/api/messages/between - points to the GET view that returns
    messages between the specified interval. It requires token authentication
    to identify the user. No request body is needed for this API call (So far,
    this view is not usable, as we still need a way to specify the time
    interval, so just use the <all> view for now).

    - <server url>/api/messages/send - points to the POST view that adds a new
    message to a group chat. It requires token authentication to identify the
    user. It will not send messages if the user is not part of the chat it
    specifies. The request should be formatted as follows

        {
            "chat_id": <the chat id of the chat to send the message>,
            "content": <the text content of the message>
        }

    Note that <chat_id> and <content> do not have to be expressed in that order.
"""

from django.urls import path
from . import views


urlpatterns = [
    path('chats', views.get_chats, name='api-get-user-chats'),
    path('<uuid:chat_id>', views.get_most_recent_message_time, name='api-get-most-recent-message-time'),
    path('leave/<uuid:chat_id>', views.leave_chat, name='api-leave-chat'),
    path('add-member/<uuid:chat_id>', views.add_member, name='api-add-member'),
    path('create-chat/', views.create_chat, name='api-create-chat'),
    path('delete-chat/<uuid:chat_id>', views.delete_chat,
         name='api-delte-chat'),
    path('all/<uuid:chat_id>', views.get_all_messages, name='api-get-messages'),
    path('between', views.get_messages_by_time_interval,
         name='api-get-interval-messages'),
    path('send', views.send_message, name='api-send-messages'),
    path('send-quest-message', views.send_quest_message, name="api-send-quest-messages"),
    path('send-submitted-quest-message', views.send_submitted_quest_message, name="api-send-submitted-quest-messages"),
    path('send-ai-generated-user-quest-message/', views.send_ai_generated_user_quest_message, name="api-send-ai-generated-user-quest-messages"),
    path('send-ai-generated-user-quest-completion-message/', views.send_ai_generated_user_quest_completion_message,
         name="api-send-ai-generated-user-quest-completion-messages"),
    path('get-all-chat-last-access-times', views.get_all_chat_last_access_times, name="api-get-all-chat-last-access-times"),
    path('update-chat-last-access-time', views.update_chat_last_access_time, name='api-update-chat-last-access-time'),
    path('get-num-unread-messages/<uuid:chat_id>', views.get_num_unread_messages, name='api-get-num-unread-messages'),
    path('rename-chat', views.rename_chat, name="api-rename-chat"),
    path('remove-member', views.remove_chat_member, name="api-remove-chat-member"),
    path('add-admin/<uuid:chat_id>', views.promote_chat_admin, name="api-add-chat-admin"),
    path('remove-admin/<uuid:chat_id>', views.demote_chat_admin, name="api-remove-chat-admin"),
    path('clear/<uuid:chat_id>', views.clear_chat, name="api-clear-chat"),
    path('get-all-chat-metadata', views.get_all_chat_metadata, name='api-get-all-chat-metadata'),
    path('get-chat-members/<uuid:chat_id>', views.get_chat_members, name='api-get-chat-members'),
    path('profile-picture/<uuid:chat_id>', views.upload_chat_profile_picture, name='api-upload-chat-profile-picture'),
    path('profile-picture/<uuid:chat_id>/remove', views.remove_chat_profile_picture, name='api-remove-chat-profile-picture'),
]
