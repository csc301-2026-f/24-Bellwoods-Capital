from django.urls import path
from . import views

urlpatterns = [
    path('get-achievements/', views.GetAllAchievements.as_view(), name="get-achievements"),
]