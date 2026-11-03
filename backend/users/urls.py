from django.urls import path
from rest_framework.authtoken.views import obtain_auth_token
from django.contrib.auth import views as auth_views
from .views import *
from .apple_auth import apple_sign_in
from .google_auth import social_login

urlpatterns = [
    path('login/', obtain_auth_token, name="api-user-login"),
    path('register/', register, name="api-user-register"),
    path('social-login/', social_login, name="api-user-social-login"),
    path('apple/', apple_sign_in, name="api-user-apple-sign-in"),
    path('is_admin/', is_admin, name="api-user-is-admin"),
    path('is_valid_token/', is_valid_token, name="api-user-is-valid-token"),
    path('is_active/', is_active, name="api-user-is-active"),
    path('get_notification_time/', get_preferred_notification_time,
         name="api-user-get-notification-time"),
    path('set_notification_time/', set_preferred_notification_time,
         name="api-user-set-notification-time"),
    path('get_streak_reminder_settings/', get_streak_reminder_settings,
         name="api-user-get-streak-reminder-settings"),
    path('set_streak_reminder_settings/', set_streak_reminder_settings,
         name="api-user-set-streak-reminder-settings"),
    path('get_user_meta/', get_user_meta,
         name="api-user-set-notification-time"),

    path('delete_user/', delete_user, name="api-delete-user"),
    path('delete-user-page/', delete_user_page, name="delete-user-page"),
    path('external_delete_user/', external_delete_user,
         name="api-external-delete-user"),
    path('delete-user-submitted-quest/<int:quest_id>/',
         delete_user_submitted_quest, name="api-delete-user-submitted-quest"),
    path('delete-user-submitted-journey/<int:journey_id>/',
         delete_user_submitted_journey, name="api-delete-user-submitted-journey"),
    path('delete/<uidb64>/<token>/', confirm_delete, name="confirm-delete"),

    path('emailVerification/<uidb64>/<token>', activate, name='emailActivate'),

    path('send_buddy_request/', send_buddy_request,
         name="api-send-buddy-request"),
    path('accept_buddy_request/', accept_buddy_request,
         name="api-accept-buddy-request"),
    path('reject_buddy_request/', reject_buddy_request,
         name="api-reject-buddy-request"),
    path('fetch_buddy_request/', fetch_buddy_request,
         name="api-fetch-buddy-request"),
    path('fetch_buddy/', fetch_buddy, name="api-fetch-buddy"),
    path('fetch_buddy_by_username/', fetch_buddy_by_username, name="api-fetch-buddy-by-username"),
    path('fetch_all_users/', fetch_all_users, name="api-fetch-users"),
    path('fetch_user_by_username/', fetch_user_by_username, name="api-fetch-user-by-username"),
    path('reset_password/', reset_password, name="api-reset_password"),

    path('reset_password_sent/',
         auth_views.PasswordResetDoneView.as_view(
             template_name="users/password_reset_sent.html"),
         name="password_reset_done"),

    path('reset/<uidb64>/<token>/',
         auth_views.PasswordResetConfirmView.as_view(
             template_name="users/password_reset_form.html"),
         name="password_reset_confirm"),

    path('reset_password_complete/',
         auth_views.PasswordResetCompleteView.as_view(
             template_name="users/password_reset_done.html"),
         name="password_reset_complete"),

    path('active_journeys/<int:jid>/', active_journeys,
         name="api-active-journeys"),
    path('get_active_journeys/', get_active_journeys,
         name="api-get-active-journeys"),
    path('sample-non-buddy/', get_random_non_buddy, name='api-get-random-user'),
    path('set-expo-token/', set_expo_token, name='api-set-expo-token'),
    path('set-user-interests/', set_user_interests,
         name='api-set-user-interests'),
    path('get-user-interests/', get_user_interests,
         name='api-get-user-interests'),
    path('get-user-playlist/', playlist, name='api-get-user-playlist'),

    path('add-user-quest-playlist/<int:quest_id>/', add_user_quest_to_playlist,
         name='api-add-user-quest-to-playlist'),
    path('add-user-submitted-quest-playlist/<int:quest_id>/',
         add_user_submitted_quest_to_playlist,
         name='api-add-user-submitted-quest-playlist'),
    path('delete-playlist-quest/<int:quest_id>/', delete_playlist_quest,
         name='api-delete-playlist-quest'),
    path('add-shared-user-quest/<int:quest_id>/', add_shared_user_quest,
         name='api-add-shared-user-quest'),

    path('get-user-journey-playlist/', journey_playlist,
         name='api-get-user-journey-playlist'),
    path('add-user-journey-playlist/<int:journey_id>/',
         add_user_journey_to_playlist, name='api-add-user-journey-to-playlist'),
    path('delete-playlist-journey/<int:journey_id>/', delete_playlist_journey,
         name='api-delete-playlist-journey'),

    path('get-user-email/', get_user_email, name="api-get-user-email"),
    path('get-users-with-search/', get_users_with_search,
         name='get-users-with-search'),
    path('set-phone-number/', set_phone_number, name='set-phone-number'),
    path('get-user-with-phone-number/', get_user_with_phone_number,
         name='get-user-with-phone-number'),
    path('get-name-with-username/', get_name_with_username,
         name='get-name-with-username'),
    path('set-username/', set_username, name='set-username'),
    path('set-display-name/', set_display_name, name='set-display-name'),
    path('set-user-bio/', set_user_bio, name='set-user-bio'),
    path('upload-profile-picture/', upload_profile_picture,
         name='upload-profile-picture'),
    path('request-email-change/', request_email_change,
         name='request-email-change'),
    path('confirm-email-change/<uidb64>/<token>/', confirm_email_change,
         name='confirm-email-change'),

    path('remove-buddy/', remove_buddy, name="api-remove-buddy"),
    path('get-user-profile/', get_profile, name="api-get-user-profile"),
    path('coins', get_coins, name='api-get-coins'),
]
