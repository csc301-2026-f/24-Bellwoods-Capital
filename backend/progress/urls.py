from django.urls import path
from . import views

urlpatterns = [
    path('getJourneyProgress/<int:jid>/', views.progress,
        name="api-progress-getJourneyProgress"),
    path('completeQuest/<int:qid>/', views.complete_quest,
        name="api-progress-completeQuest"),
    path('completeSubmittedQuest/<int:qid>/', views.complete_submitted_quest,
        name="api-progress-completeSubmittedQuest"),
    path('completeAIGeneratedUserQuest/<int:qid>/', views.complete_ai_generated_user_quest,
        name="api-progress-completeAIGeneratedUserQuest"),
    path('skipQuest/<int:qid>/', views.complete_quest,
        name="api-progress-skipQuest"),
    path('checkCompleteJourney/<int:jid>/', views.check_complete_journey,
        name="api-progress-getCompletedJourneys"),
    path('incompleteJourney/', views.incomplete_journey,
        name="api-progress-incompleteJourney"),
    path('dropJourney/<int:jid>/', views.drop_journey,
        name="api-progress-dropJourney"),
    path('get-quest-history', views.get_completed_history,
        name="quest-history"),
    path('get-streak', views.get_streaks,
        name="streak"),
    path('getJourneyProgressNew/<int:jid>/', views.get_journey_progress,
         name="api-progress-getJourneyProgressNew"),
    path('getSubmittedJourneyProgressNew/<int:jid>/', views.get_submitted_journey_progress,
         name="api-progress-getSubmittedJourneyProgressNew"),
    # path('startJourney/<int:jid>/', views.start_journey,
    #      name="api-progress-startJourney"),
    path('addQuest/<int:jid>/<int:qid>/', views.add_quest, name="api-progress-addQuest")
]
