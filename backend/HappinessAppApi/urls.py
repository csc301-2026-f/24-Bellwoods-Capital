"""HappinessAppApi URL Configuration

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/3.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from . import views
from django.conf.urls.static import static 
from django.conf import settings
from django.contrib.staticfiles.urls import staticfiles_urlpatterns

urlpatterns = [
    path('', views.home),
    path('admin/', admin.site.urls),
    path('api/journeys/', include('journeys.urls')),
    path('api/auth/', include('users.urls')),
    path('api/progress/', include('progress.urls')),
    path('api/questdata/', include('questdata.urls')),
    path('api/messages/', include('inbox.urls')),
    path('api/survey/', include('survey.urls')),
    path('api/surveydata/', include('surveydata.urls')),
    path('api/achievements/', include('achievements.urls')),
    path('api/chatbot/', include('chatbot.urls')),
    path('api/push-tokens/', include('notifications.urls')),
]  

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
urlpatterns += staticfiles_urlpatterns()
