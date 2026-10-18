from django.urls import path

from .views import register_push_token, unregister_push_token


urlpatterns = [
    # mapping URL to a Django view function
    path(
        "register/",
        register_push_token,
        name="register-push-token",
    ),
    path(
        "unregister/",
        unregister_push_token,
        name="unregister-push-token",
    ),
]
