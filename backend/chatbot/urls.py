from django.urls import path
from rest_framework.authtoken.views import obtain_auth_token
from django.contrib.auth import views as auth_views
from .views import *

urlpatterns = [
    path('get-response', get_response),
    path('clear-chat', clear_chat),
    path('get-history', get_history),
]