from django.test import TestCase, RequestFactory
from .models import *
from .views import *
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from users.models import User, UserMeta
from users.tests import UserTestCase

from datetime import date, timedelta

# Create your tests here.

class StreakTestCase(TestCase):
    """
    Test Cases for Streaks
    """
    client: APIClient
    factory: RequestFactory
    user: User

    def setUp(self) -> None:
        self.client = APIClient()
        self.factory = RequestFactory()

        # Create a sample user
        new_user = User.objects.create_user(
                username="username",
                email="test@test.com",
                password="password"
            )
        new_user.is_active = False
        print("Trying to save user ...")
        new_user.save()

        print("Trying to save user meta ...")
        UserMeta(
                user=new_user, 
                firstname="firstname",
                lastname="lastname",
                age=900, 
                sex="M"
            ).save()
        
        print("Trying to get user ...")
        self.user = User.objects.get(username="username")

        # Insert a sample streaks row that was made yesterday
        Streaks(
                user=self.user, streak=1, 
                last_logged=(date.today() - timedelta(days=1)), 
                longest_streak=1
            ).save()
    
    """
    Test that when the user completes a quest
        the longest_streak attribute correctly updates
    """
    def test_longest_streak(self) -> None:
        # Sample test data
        data = {
            "jid": None,
            "answer": "answer",
            "feeling_rating": 5,
            "quest_rating": 5,
            "survey_answer": "surveyAnswer"
        }

        # Create a request
        request = self.factory.post(path='completeQuest/<int:qid>/', data=data, content_type='application/json')

        # Create a response
        response = complete_quest(request, 1)

        # Ensure the function passes
        self.assertEqual(response.status_code, 200)

        try:
            # Get the streak objects that was just updated
            current_streak = Streaks.objects.get(user=self.user)

            # Check that the longest_streak has been updated
            assert current_streak.longest_streak == 2

        except Exception as e:
            print(e)
            assert False
        
    