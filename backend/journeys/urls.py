from django.urls import path
from . import views

urlpatterns = [
    path('', views.journeys, name="api-journeys"),
    path('<int:jid>/', views.journey, name="api-journey"),
    path('<int:jid>/quests/', views.quests, name="api-quests"),
    path('quests/<int:qid>/', views.quest,
         name="api-quest"),
    path('<int:jid>/reorder-quests', views.re_order,
         name="api-re-order"),
    path('submit-journeys/', views.CreateNewJourneyView.as_view(), name="api-submit-journeys"),
    path('new-quest', views.CreateNewQuestView.as_view(), name="api-new-quest"),
    path('submit-journeys/<int:jid>/', views.update_user_journey, name="api-update-user-journey"),
    path('submit-quests/<int:qid>/', views.update_user_quest, name="api-update-user-quest"),
    path('<int:jid>/reorder-quests/', views.re_order, name="api-re-order"),
    path('get-featured-quests/', views.get_featured_quests, name="api-get-featured-quests"),
    path('get-user-quests/', views.get_user_quests, name='get-user-quests'),
    path('sharedQuests/', views.shared_quests, name='shared-quests'),
    path('createdJourneys/', views.get_created_journeys, name="api-get-created-journeys"),
    path('add-user-favourite-journeys/<int:jid>/<str:submitted>/', views.favourite_journey, name="api-add-favourite-journey"),
    path('remove-user-favourite-journeys/<int:jid>/<str:submitted>/', views.unfavourite_journey, name="api-remove-favourite-journey"),
    path('get-favourite-journeys/', views.get_favourite_journey, name="api-get-favourite-journeys"),
    path('is-journey-favourited/<int:jid>/', views.is_favourited_j, name="api-is-journey-fav"),

    path('get-all-quest-types', views.get_all_quest_types, name="api-get-all-quest-types"),
    path('locked-quests', views.LockedQuestListView.as_view(), name="api-get-locked-quests"),
    path('unlock-quest', views.unlock_quest, name="api-unlock-quest"),
    path('get-ai-generated-quests/', views.get_ai_generated_quests, name="api-get-ai-generated-quests"),
    path('generate-new-ai-quests/', views.generate_new_ai_quests, name="api-generate-new-ai-quests"),
    path('hide-quest/<int:qid>/', views.hide_quest, name="api-hide-quest"),
    path('unhide-quest/<int:qid>/', views.unhide_quest, name="api-unhide-quest"),
    path('get-hidden-quests/', views.get_hidden_quests, name="api-get-hidden-quests"),
]
