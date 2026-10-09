from django.urls import path
from . import views


urlpatterns = [
    path('', views.surveys, name="api-surveys"),
    path('<int:sid>/', views.survey, name="api-survey"),
    path('<int:sid>/questions/', views.questions, name="api-questions"),
    path('<int:sid>/questions/<int:qid>/', views.question, name="api-question"),
]