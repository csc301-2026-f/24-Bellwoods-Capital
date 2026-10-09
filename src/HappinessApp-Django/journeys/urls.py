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
    path('submit-journeys', views.submit_journeys, name="api-submit-journeys"),
    path('new-quest', views.CreateNewQuestView.as_view(), name="api-new-quest"),
    path('submit-journeys/<int:jid>', views.update_user_journey, name="api-update-user-journey"),
    path('submit-quests/<int:qid>', views.update_user_quest, name="api-update-user-quest"),
    path('<int:jid>/reorder-quests/', views.re_order, name="api-re-order"),
    path('allquests/', views.all_quests, name="api-all-quests"),
    path('userquests/', views.user_quests, name='user-quests'),
    path('sharedquests/', views.shared_quests, name='shared-quests'),
]
