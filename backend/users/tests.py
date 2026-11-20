from django.test import TestCase, RequestFactory
from .views import *
from .models import *
from journeys.models import Quest, Journey
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient
from unittest import mock

# Create your tests here.
class UserTestCase(TestCase):
    """This is a test class for functions of the User model.

    Additonally, the tutorial I am following to create the tests is this:
    https://docs.djangoproject.com/en/4.1/topics/testing/advanced/#django.test.RequestFactory
    """
    client: APIClient
    factory: RequestFactory
    user: User

    def setUp(self) -> None:
        self.client = APIClient()
        self.factory = RequestFactory()

        # Create a test user with UserMeta data
        self.user = User.objects.create_user(
            username='username',
            email='test.email@gmail.com',
            password='p@$$w0rd'
        )
        self.user_meta = UserMeta.objects.create(
            user=self.user,
            firstname='firstName',
            lastname='lastName',
            age=20,
            phone_number='1234567'

        )

        # Authenticate the client
        self.client.login(username='username', password='p@$$w0rd')
        token, _ = Token.objects.get_or_create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + token.key)

    # Test user registration
    def test_registration(self) -> None:
        # Data for the test user.
        data = {
            'firstname': 'hank',
            'lastname': 'hank',
            'username': 'awesomepossumguy',
            'email': 'theemail.email@gmail.com',
            'password': 'p@$$w0rd',
            'age': '23',
            'sex': 'M'
        }

        # Create a request
        request = self.factory.post(path='/register/', data=data, content_type='application/json')

        # Create a response
        response = register(request)

        # Check if the function passes
        self.assertEqual(response.status_code, 200)

        try:
            # Try and see if the user exists
            self.user = User.objects.get(username='awesomepossumguy')

            # Check if the user does exist
            self.assertIsNotNone(self.user)

            # Call the test case for user_meta, because I need it to run after creating a user.
            self.test_login()

        except Exception as e:
            # Print the error stack if the registration fails.
            print(e)
            assert False


    # Test the login feature.
    def test_login(self) -> None:
        """Test login function."""
        # Use the client to send a login request.
        # response = self.client.post(path='/login/', data={'username': 'username', 'password': 'p@$$w0rd'},
        #             HTTP_ACCEPT='application/json', content_type='application/json')

        response = self.client.login(username='username', password='p@$$w0rd')


        # See if we have the correct user.
        # I used this stack overflow post for help:
        # https://stackoverflow.com/questions/5660952/test-that-user-was-logged-in-successfully/6013115#6013115
        self.assertTrue(int(self.client.session['_auth_user_id']), self.user.id)

        # Check the response code
        self.assertTrue(response)

        # In order to run tests for the other classes that require the authorization header,
        # I have to get the authorization token, and set the header manually.
        # I followed this tutorial to implement the lines below:
        # https://www.django-rest-framework.org/api-guide/testing/
        token = Token.objects.get(user__username=self.user.username)
        self.client.credentials(HTTP_AUTHORIZATION='Token '+token.key)


    # Test user meta returns properly
    def test_get_user_meta(self) -> None:
        """Test whether we can get user meta data."""
        # The main purpose of this test is to see if I can pass the django authentication framework.

        # call the get user meta function. I used these sources to help me use the reverse function:
        # https://stackoverflow.com/questions/70284189/how-to-use-django-test-self-client-get-to-get-user-detail-with-url-like-this-us
        # https://docs.djangoproject.com/en/4.1/ref/urlresolvers/
        url = reverse(viewname="api-user-set-notification-time")

        # Check if the client is authenticated.
        self.assertTrue(int(self.client.session['_auth_user_id']), self.user.id)

        # Ask for user meta
        response = self.client.get(path=url, HTTP_ACCEPT='application/json',
                    content_type='application/json')

        # Check if the function passes
        self.assertEqual(response.status_code, 200)


    def test_get_active_journeys(self) -> None:
        """Test whether we the function get_active_journeys returns a 200 response."""
        url = reverse(viewname="api-get-active-journeys")

        response = self.client.get(path=url)

        # Check if the function passes without errors
        self.assertEqual(response.status_code, 200)

    def test_login(self):
        """Test user login API."""
        response = self.client.post(reverse('api-user-login'), {
            'username': 'username',
            'password': 'p@$$w0rd'
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('token', response.data)

    def test_login_with_email(self):
        """Test that an active account can receive a token using its email address."""
        response = self.client.post(reverse('api-user-login'), {
            'identifier': 'TEST.EMAIL@gmail.com',
            'password': 'p@$$w0rd'
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('token', response.data)
        self.assertEqual(response.data['username'], self.user.username)

    def test_activation_check_accepts_email(self):
        """Test that the activation check finds an account by email address."""
        response = self.client.get(reverse('api-user-is-active'), {
            'identifier': 'TEST.EMAIL@gmail.com'
        })
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['active'])

    def test_get_user_meta(self):
        """Test fetching user meta data."""
        response = self.client.get(reverse('api-user-set-notification-time'), format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['firstname'], 'firstName')
        self.assertEqual(response.data['lastname'], 'lastName')

    def test_set_phone_number(self):
        """Test setting a phone number for the user."""
        data = {'phone_number': '9876543'}
        response = self.client.post(reverse('set-phone-number'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['phone_number'], 9876543)
        self.user_meta.refresh_from_db()
        self.assertEqual(self.user_meta.phone_number, '9876543')

    def test_fuzzy_query_by_name(self):
        """Test querying users by full name."""
        data = {"to": "firstName lastName"}
        response = self.client.post(reverse('get-users-with-search'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('username', response.data['response'])

    def test_fuzzy_query_partial_name(self):
        """Test querying users with partial name match."""
        data = {"to": "first"}
        response = self.client.post(reverse('get-users-with-search'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('username', response.data['response'])

    def test_fuzzy_query_by_username(self):
        """Test querying users by partial username."""
        data = {"to": "user"}
        response = self.client.post(reverse('get-users-with-search'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('username', response.data['response'])

    def test_fuzzy_query_by_phone_number(self):
        """Test querying users by phone number."""
        data = {"to": "1234"}
        response = self.client.post(reverse('get-users-with-search'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('username', response.data['response'])

    def test_invalid_query(self):
        """Test querying with data that matches no users."""
        data = {"to": "nonexistent"}
        response = self.client.post(reverse('get-users-with-search'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data['response']), 0)


        data = {"to": "use"}
        request = self.factory.post(path='/get-users-with-search/', data=data, content_type='application/json')
        response = get_users_with_search(request=request)
        self.assertEqual(len(response.data['response']), 1)
        self.assertIn("username", response.data['response'][0])

    def test_delete_user(self):
        """Test user deletion API."""
        response = self.client.delete(reverse('api-delete-user'), format='json')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.filter(username='username').exists())

    def test_get_active_journeys(self):
        """Test fetching active journeys for the user."""
        response = self.client.get(reverse('api-get-active-journeys'), format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual([], response.data) # Should have no active journeys

    def test_set_user_interests(self):
        """Test setting user interests."""
        data = {'interests': ['coding', 'reading']}
        response = self.client.post(reverse('api-set-user-interests'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['interests'], ['coding', 'reading'])

    def test_get_user_email(self):
        """Test fetching user email."""
        response = self.client.get(reverse('api-get-user-email'), format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['email'], 'test.email@gmail.com')

    def test_start_journey(self):
        """ Test starting a journey."""

        # Create test quest 1
        quest_1 = Quest.objects.create(name="Test Quest 1", description="Test Quest 1 Description")
        quest_1.save()

        # Create test quest 2
        quest_2 = Quest.objects.create(name="Test Quest 1", description="Test Quest 1 Description")
        quest_2.save()

        # Create a test journey with the two quests
        journey = Journey.objects.create(name="Test Journey", description="Test Journey Description")
        journey.save()

        # Add quest 1 to journey
        journeyQuests = JourneyQuests.objects.create(journey_id=journey.pk, quest_id=quest_1.pk, order=1)
        journeyQuests.save()

        # Add quest 2 to journey
        journeyQuests = JourneyQuests.objects.create(journey_id=journey.pk, quest_id=quest_2.pk, order=2)
        journeyQuests.save()

        assert(self.user.active_journeys.count() == 0)
        url = reverse(viewname="api-active-journeys", kwargs={'jid':journey.pk})
        response = self.client.post(url)

        assert(self.user.active_journeys.count() == 1)

        assert(self.user.active_journeys.get() == journey)

        url = reverse(viewname="api-get-active-journeys")
        response = self.client.get(url)
        assert(len(response.data) == 1)


    def test_get_streak_reminder_settings_defaults(self):
        response = self.client.get(reverse('api-user-get-streak-reminder-settings'), format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['enabled'], True)
        self.assertEqual(response.data['timezone'], 'America/Toronto')
        self.assertEqual(str(response.data['time']), '09:00:00')

    def test_set_streak_reminder_settings(self):
        data = {'enabled': False, 'timezone': 'Asia/Tokyo', 'time': '20:30:00'}
        response = self.client.post(reverse('api-user-set-streak-reminder-settings'), data=data, format='json')
        self.assertEqual(response.status_code, 200)
        self.user_meta.refresh_from_db()
        self.assertFalse(self.user_meta.streak_reminders_enabled)
        self.assertEqual(self.user_meta.timezone, 'Asia/Tokyo')
        self.assertEqual(str(self.user_meta.pref_alert_time), '20:30:00')

    def test_set_streak_reminder_settings_rejects_invalid_values(self):
        url = reverse('api-user-set-streak-reminder-settings')
        for data in ({'timezone': 'Not/AZone'}, {'timezone': []}, {'timezone': {}}, {'timezone': None},
                     {'enabled': 'false'}, {'time': '8pm'}, {'time': []}, {'time': None}):
            response = self.client.post(url, data=data, format='json')
            self.assertEqual(response.status_code, 400)
        self.user_meta.refresh_from_db()
        self.assertTrue(self.user_meta.streak_reminders_enabled)
        self.assertEqual(self.user_meta.timezone, 'America/Toronto')

class BioTest(TestCase):
    """Tests for the set_user_bio endpoint"""

    def setUp(self) -> None:
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="biouser",
            email="biouser@example.com",
            password="pass12345")
        self.user_meta = UserMeta.objects.create(
            user=self.user,
            firstname="Bio",
            lastname="User",
            age=20,
            phone_number="1234567")
        self.client.force_authenticate(user=self.user)

    def set_bio(self, data):
        return self.client.post(reverse("set-user-bio"), data=data, format="json")

    def saved_bio(self):
        self.user_meta.refresh_from_db()
        return self.user_meta.bio

    def test_set_bio_saves_it(self) -> None:
        response = self.set_bio({"bio": "I love hiking"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["bio"], "I love hiking")
        self.assertEqual(self.saved_bio(), "I love hiking")

    def test_bio_at_max_length_is_allowed(self) -> None:
        response = self.set_bio({"bio": "a" * 150})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(self.saved_bio()), 150)

    def test_bio_over_max_length_is_rejected(self) -> None:
        self.set_bio({"bio": "old bio"})
        response = self.set_bio({"bio": "a" * 151})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.data)
        self.assertEqual(self.saved_bio(), "old bio")

    def test_trailing_spaces_do_not_count_toward_limit(self) -> None:
        response = self.set_bio({"bio": "a" * 150 + "     "})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_bio(), "a" * 150)

    def test_trailing_whitespace_removed_leading_kept(self) -> None:
        self.set_bio({"bio": "  hi  "})
        self.assertEqual(self.saved_bio(), "  hi")

    def test_empty_bio_clears_bio(self) -> None:
        self.set_bio({"bio": "old bio"})
        response = self.set_bio({"bio": ""})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_bio(), "")

    def test_whitespace_only_bio_clears_bio(self) -> None:
        self.set_bio({"bio": "old bio"})
        response = self.set_bio({"bio": "     "})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_bio(), "")

    def test_non_text_bio_is_rejected(self) -> None:
        response = self.set_bio({"bio": 123})
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.data)

    def test_user_without_profile_gets_404(self) -> None:
        self.user_meta.delete()
        response = self.set_bio({"bio": "hello"})
        self.assertEqual(response.status_code, 404)

    def test_unauthenticated_request_is_rejected(self) -> None:
        self.client.force_authenticate(user=None)
        response = self.set_bio({"bio": "hello"})
        self.assertEqual(response.status_code, 401)

    def test_get_is_not_allowed(self) -> None:
        response = self.client.get(reverse("set-user-bio"))
        self.assertEqual(response.status_code, 405)

    def test_other_users_can_see_bio(self) -> None:
        self.set_bio({"bio": "I love hiking"})
        viewer = User.objects.create_user(username="viewer", email="viewer@example.com", password="pass12345")
        self.client.force_authenticate(user=viewer)
        response = self.client.post(reverse("api-fetch-user-by-username"), {"username": "biouser"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["bio"], "I love hiking")
class PronounsTest(TestCase):
    """Tests for the set_user_pronouns endpoint"""

    def setUp(self) -> None:
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="pronounsuser",
            email="pronounsuser@example.com",
            password="pass12345")
        self.user_meta = UserMeta.objects.create(
            user=self.user,
            firstname="Pronouns",
            lastname="User",
            age=20,
            phone_number="7654321")
        self.client.force_authenticate(user=self.user)

    def set_pronouns(self, pronouns):
        return self.client.post(reverse("set-user-pronouns"), data={"pronouns": pronouns}, format="json")

    def saved_pronouns(self):
        self.user_meta.refresh_from_db()
        return self.user_meta.pronouns

    def test_set_pronouns_saves_them_in_order(self) -> None:
        response = self.set_pronouns(["they", "them"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["pronouns"], ["they", "them"])
        self.assertEqual(self.saved_pronouns(), ["they", "them"])

    def test_four_pronouns_are_allowed(self) -> None:
        response = self.set_pronouns(["he", "him", "they", "them"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_pronouns(), ["he", "him", "they", "them"])

    def test_five_pronouns_are_rejected(self) -> None:
        self.set_pronouns(["he", "him"])
        response = self.set_pronouns(["a", "b", "c", "d", "e"])
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.data)
        self.assertEqual(self.saved_pronouns(), ["he", "him"])

    def test_pronoun_at_max_length_is_allowed(self) -> None:
        response = self.set_pronouns(["a" * 10])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_pronouns(), ["a" * 10])

    def test_pronoun_over_max_length_is_rejected(self) -> None:
        response = self.set_pronouns(["a" * 11])
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.saved_pronouns(), [])

    def test_spaces_are_trimmed_and_empty_tags_dropped(self) -> None:
        response = self.set_pronouns(["  he ", "", "   ", "him"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_pronouns(), ["he", "him"])

    def test_duplicates_are_removed_ignoring_case(self) -> None:
        response = self.set_pronouns(["he", "HE", "him", "He"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_pronouns(), ["he", "him"])

    def test_duplicates_do_not_count_toward_limit(self) -> None:
        response = self.set_pronouns(["he", "him", "he", "him", "they"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_pronouns(), ["he", "him", "they"])

    def test_slash_inside_a_pronoun_is_rejected(self) -> None:
        response = self.set_pronouns(["he/him"])
        self.assertEqual(response.status_code, 400)

    def test_empty_list_clears_pronouns(self) -> None:
        self.set_pronouns(["she", "her"])
        response = self.set_pronouns([])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.saved_pronouns(), [])

    def test_plain_string_is_rejected(self) -> None:
        response = self.set_pronouns("he/him")
        self.assertEqual(response.status_code, 400)

    def test_non_text_pronoun_is_rejected(self) -> None:
        response = self.set_pronouns(["he", 5])
        self.assertEqual(response.status_code, 400)

    def test_no_profile_returns_404(self) -> None:
        self.user_meta.delete()
        response = self.set_pronouns(["he"])
        self.assertEqual(response.status_code, 404)

    def test_unauthenticated_request_is_rejected(self) -> None:
        response = APIClient().post(reverse("set-user-pronouns"), data={"pronouns": ["he"]}, format="json")
        self.assertEqual(response.status_code, 401)

    def test_get_is_not_allowed(self) -> None:
        response = self.client.get(reverse("set-user-pronouns"))
        self.assertEqual(response.status_code, 405)

    def test_other_users_can_see_pronouns(self) -> None:
        self.set_pronouns(["they", "them"])
        other = User.objects.create_user(username="viewer", email="viewer@example.com", password="pass12345")
        viewer_client = APIClient()
        viewer_client.force_authenticate(user=other)
        response = viewer_client.post(reverse("api-fetch-user-by-username"),
                                      data={"username": "pronounsuser"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["pronouns"], ["they", "them"])


class SimultaneousProfileSaveTest(TestCase):
    """Saving the bio and pronouns at the same time must not undo each other"""

    def setUp(self) -> None:
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="bothsaver",
            email="bothsaver@example.com",
            password="pass12345")
        self.user_meta = UserMeta.objects.create(
            user=self.user,
            firstname="Both",
            lastname="Saver",
            age=20,
            phone_number="5550002")
        self.client.force_authenticate(user=self.user)

    def stale_profile(self):
        # Both requests load the profile up front, before either one saves
        first_load = UserMeta.objects.get(pk=self.user_meta.pk)
        second_load = UserMeta.objects.get(pk=self.user_meta.pk)
        lookup = mock.MagicMock()
        lookup.first.side_effect = [first_load, second_load]
        return mock.patch("users.views.UserMeta.objects.filter", return_value=lookup)

    def test_saving_bio_does_not_undo_new_pronouns(self) -> None:
        with self.stale_profile():
            self.client.post(reverse("set-user-pronouns"), data={"pronouns": ["they", "them"]}, format="json")
            self.client.post(reverse("set-user-bio"), data={"bio": "I love hiking"}, format="json")
        self.user_meta.refresh_from_db()
        self.assertEqual(self.user_meta.bio, "I love hiking")
        self.assertEqual(self.user_meta.pronouns, ["they", "them"])

    def test_saving_pronouns_does_not_undo_new_bio(self) -> None:
        with self.stale_profile():
            self.client.post(reverse("set-user-bio"), data={"bio": "I love hiking"}, format="json")
            self.client.post(reverse("set-user-pronouns"), data={"pronouns": ["they", "them"]}, format="json")
        self.user_meta.refresh_from_db()
        self.assertEqual(self.user_meta.bio, "I love hiking")
        self.assertEqual(self.user_meta.pronouns, ["they", "them"])
class ProfilePrivacyTest(TestCase):
    """Tests for the set_profile_privacy endpoint and how private profiles look to other users"""

    def setUp(self) -> None:
        self.owner = User.objects.create_user(username="privateowner", email="privateowner@example.com", password="pass12345")
        self.owner_meta = UserMeta.objects.create(user=self.owner, firstname="Priv", lastname="Owner", age=20,
                                                  phone_number="5550010", bio="Secret bio", pronouns=["they", "them"])
        self.owner_client = APIClient()
        self.owner_client.force_authenticate(user=self.owner)

    def make_user(self, username, phone_number):
        user = User.objects.create_user(username=username, email=f"{username}@example.com", password="pass12345")
        UserMeta.objects.create(user=user, firstname="Other", lastname="User", age=20, phone_number=phone_number)
        client = APIClient()
        client.force_authenticate(user=user)
        return user, client

    def set_privacy(self, value):
        return self.owner_client.post(reverse("set-profile-privacy"), data={"is_private": value}, format="json")

    def view_owner(self, client):
        response = client.post(reverse("api-fetch-user-by-username"), data={"username": "privateowner"}, format="json")
        self.assertEqual(response.status_code, 200)
        return response.data["user"]

    def assert_locked(self, user_data):
        self.assertTrue(user_data["is_private"])
        self.assertEqual(user_data["username"], "privateowner")
        self.assertEqual(user_data["firstname"], "Priv")
        self.assertEqual(user_data["bio"], "Secret bio")
        self.assertEqual(user_data["pronouns"], ["they", "them"])
        for hidden in ["level", "xp_carryover", "level_xp_requirement"]:
            self.assertNotIn(hidden, user_data)

    def test_profiles_are_public_by_default(self) -> None:
        self.assertFalse(self.owner_meta.is_private)

    def test_make_profile_private(self) -> None:
        response = self.set_privacy(True)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["is_private"], True)
        self.owner_meta.refresh_from_db()
        self.assertTrue(self.owner_meta.is_private)

    def test_make_profile_public_again(self) -> None:
        self.set_privacy(True)
        response = self.set_privacy(False)
        self.assertEqual(response.status_code, 200)
        self.owner_meta.refresh_from_db()
        self.assertFalse(self.owner_meta.is_private)

    def test_non_boolean_is_rejected(self) -> None:
        for bad in ["true", 1, None]:
            response = self.set_privacy(bad)
            self.assertEqual(response.status_code, 400)
        self.owner_meta.refresh_from_db()
        self.assertFalse(self.owner_meta.is_private)

    def test_missing_value_is_rejected(self) -> None:
        response = self.owner_client.post(reverse("set-profile-privacy"), data={}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_changing_privacy_keeps_bio_and_pronouns(self) -> None:
        self.set_privacy(True)
        self.owner_meta.refresh_from_db()
        self.assertEqual(self.owner_meta.bio, "Secret bio")
        self.assertEqual(self.owner_meta.pronouns, ["they", "them"])

    def test_unauthenticated_request_is_rejected(self) -> None:
        response = APIClient().post(reverse("set-profile-privacy"), data={"is_private": True}, format="json")
        self.assertEqual(response.status_code, 401)

    def test_no_profile_returns_404(self) -> None:
        self.owner_meta.delete()
        response = self.set_privacy(True)
        self.assertEqual(response.status_code, 404)

    def test_own_profile_info_includes_privacy(self) -> None:
        self.set_privacy(True)
        response = self.owner_client.get("/api/auth/get_user_meta/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_private"])

    def test_stranger_sees_public_profile_in_full(self) -> None:
        _, stranger_client = self.make_user("stranger", "5550011")
        user_data = self.view_owner(stranger_client)
        self.assertFalse(user_data["is_private"])
        self.assertEqual(user_data["bio"], "Secret bio")
        self.assertEqual(user_data["pronouns"], ["they", "them"])

    def test_stranger_sees_locked_private_profile(self) -> None:
        self.set_privacy(True)
        _, stranger_client = self.make_user("stranger", "5550011")
        self.assert_locked(self.view_owner(stranger_client))

    def test_logged_out_viewer_sees_locked_private_profile(self) -> None:
        self.set_privacy(True)
        self.assert_locked(self.view_owner(APIClient()))

    def test_friend_sees_private_profile_in_full(self) -> None:
        self.set_privacy(True)
        friend, friend_client = self.make_user("friend", "5550012")
        self.owner.buddy.add(friend)
        friend.buddy.add(self.owner)
        user_data = self.view_owner(friend_client)
        self.assertTrue(user_data["is_private"])
        self.assertEqual(user_data["bio"], "Secret bio")
        self.assertEqual(user_data["pronouns"], ["they", "them"])

    def test_owner_sees_own_private_profile_in_full(self) -> None:
        self.set_privacy(True)
        user_data = self.view_owner(self.owner_client)
        self.assertEqual(user_data["bio"], "Secret bio")

    def test_unfriended_user_loses_access(self) -> None:
        self.set_privacy(True)
        friend, friend_client = self.make_user("friend", "5550012")
        self.owner.buddy.add(friend)
        friend.buddy.add(self.owner)
        self.owner.buddy.remove(friend)
        friend.buddy.remove(self.owner)
        self.assert_locked(self.view_owner(friend_client))
        


class PublicQuestsOnProfileTest(TestCase):
    """fetch_user_by_username lists the quests the person made that the viewer may see."""

    def setUp(self) -> None:
        self.owner = User.objects.create_user(username="maker", email="maker@example.com", password="pass12345")
        UserMeta.objects.create(user=self.owner, firstname="Quest", lastname="Maker", age=20, phone_number="5550101")
        self.buddy = self.make_user("makerbuddy", "5550102")
        self.stranger = self.make_user("stranger", "5550103")
        self.owner.buddy.add(self.buddy)
        self.buddy.buddy.add(self.owner)
        for name, access in [("For everyone", AccessibleBy.EVERYONE), ("For friends", AccessibleBy.FRIENDS),
                             ("Just me", AccessibleBy.PRIVATE)]:
            SubmittedQuest.objects.create(name=name, email="maker@example.com", user_name="maker",
                                          created_by=self.owner, access=access)
        # Someone else's quest the owner saved to their library isn't theirs to show.
        SubmittedQuest.objects.create(name="Saved copy", email="maker@example.com", user_name="maker",
                                      created_by=self.owner, access=AccessibleBy.EVERYONE, is_shared=True)

    def make_user(self, username, phone_number):
        user = User.objects.create_user(username=username, email=f"{username}@example.com", password="pass12345")
        UserMeta.objects.create(user=user, firstname="Other", lastname="User", age=20, phone_number=phone_number)
        return user

    def quests_seen_by(self, viewer):
        client = APIClient()
        client.force_authenticate(user=viewer)
        response = client.post(reverse("api-fetch-user-by-username"), data={"username": "maker"}, format="json")
        self.assertEqual(response.status_code, 200)
        return response.data["user"]["public_quests"]

    def test_stranger_sees_only_everyone_quests(self) -> None:
        quests = self.quests_seen_by(self.stranger)
        self.assertEqual([q["name"] for q in quests], ["For everyone"])

    def test_buddy_also_sees_friends_quests(self) -> None:
        names = {q["name"] for q in self.quests_seen_by(self.buddy)}
        self.assertEqual(names, {"For everyone", "For friends"})

    def test_creator_email_is_not_shared(self) -> None:
        quest = self.quests_seen_by(self.stranger)[0]
        self.assertNotIn("email", quest)
        self.assertTrue(quest["is_user_quest"])

    def test_private_profile_hides_quests_from_strangers(self) -> None:
        UserMeta.objects.filter(user=self.owner).update(is_private=True)
        client = APIClient()
        client.force_authenticate(user=self.stranger)
        response = client.post(reverse("api-fetch-user-by-username"), data={"username": "maker"}, format="json")
        self.assertNotIn("public_quests", response.data["user"])

    def test_request_status(self) -> None:
        Buddy_Request.objects.create(from_user=self.stranger, to_user=self.owner)
        client = APIClient()
        client.force_authenticate(user=self.stranger)
        response = client.post(reverse("api-fetch-user-by-username"), data={"username": "maker"}, format="json")
        self.assertEqual(response.data["user"]["request_status"], "sent")


class SuggestedBuddiesTest(TestCase):
    """suggested_buddies: friends of buddies first, then other users; ?q searches everyone."""

    def setUp(self) -> None:
        self.me = self.make_user("me", "5550201", monthly_xp=0)
        self.robbie = self.make_user("robbie", "5550202", monthly_xp=5)
        self.ana = self.make_user("ana", "5550203", monthly_xp=0)      # Robbie's buddy
        self.bo = self.make_user("bo", "5550204", monthly_xp=500)      # not connected, very active
        self.cy = self.make_user("cy", "5550205", monthly_xp=1)        # Robbie's buddy, asked me
        self.befriend(self.me, self.robbie)
        self.befriend(self.robbie, self.ana)
        self.befriend(self.robbie, self.cy)
        Buddy_Request.objects.create(from_user=self.cy, to_user=self.me)
        self.client = APIClient()
        self.client.force_authenticate(user=self.me)

    def make_user(self, username, phone_number, monthly_xp):
        user = User.objects.create_user(username=username, email=f"{username}@example.com", password="pass12345")
        UserMeta.objects.create(user=user, firstname=username.title(), lastname="Test", age=20,
                                phone_number=phone_number, monthly_xp=monthly_xp)
        return user

    def befriend(self, a, b):
        a.buddy.add(b)
        b.buddy.add(a)

    def get(self, **params):
        response = self.client.get(reverse("api-suggested-buddies"), params)
        self.assertEqual(response.status_code, 200)
        return response.data["users"]

    def test_friends_of_buddies_come_first(self) -> None:
        users = self.get()
        names = [u["username"] for u in users]
        self.assertEqual(names[:2], ["cy", "ana"])  # Cy asked me first; both share Robbie
        self.assertIn("bo", names)
        self.assertNotIn("robbie", names)  # already a buddy
        self.assertNotIn("me", names)
        cy, ana = users[0], users[1]
        self.assertEqual(cy["mutual_count"], 1)
        self.assertEqual(cy["mutual_names"], ["Robbie"])
        self.assertEqual(cy["status"], "received")
        self.assertEqual(cy["reason"], "Wants to be your buddy")
        self.assertEqual(ana["reason"], "Buddies with Robbie")
        bo = next(u for u in users if u["username"] == "bo")
        self.assertIsNone(bo["reason"])  # only suggested because he's active

    def test_shared_group_chats_and_interests_count(self) -> None:
        from inbox.models import Chat
        dee = self.make_user("dee", "5550206", monthly_xp=0)
        eve = self.make_user("eve", "5550207", monthly_xp=0)
        chat = Chat.objects.create(name="Morning walkers")
        chat.members.add(self.me, dee, self.robbie)
        UserMeta.objects.get(user=self.me).interests.add("kindness", "sleep")
        UserMeta.objects.get(user=eve).interests.add("kindness")
        users = self.get()
        reasons = {u["username"]: u["reason"] for u in users}
        self.assertEqual(reasons["dee"], "In Morning walkers with you")
        self.assertEqual(reasons["eve"], "Also into kindness")
        names = [u["username"] for u in users]
        # Mutual buddies outrank a shared chat, which outranks a shared interest, which outranks activity.
        self.assertLess(names.index("ana"), names.index("dee"))
        self.assertLess(names.index("dee"), names.index("eve"))
        self.assertLess(names.index("eve"), names.index("bo"))

    def test_search_filters_everyone_including_buddies(self) -> None:
        self.assertEqual([u["username"] for u in self.get(q="ro")], ["robbie"])
        self.assertEqual(self.get(q="ro")[0]["status"], "buddy")
        self.assertEqual([u["username"] for u in self.get(q="Bo")], ["bo"])
        self.assertEqual(self.get(q="zzz"), [])

    def test_people_you_asked_move_to_pending(self) -> None:
        Buddy_Request.objects.create(from_user=self.me, to_user=self.bo)
        response = self.client.get(reverse("api-suggested-buddies"))
        self.assertNotIn("bo", [u["username"] for u in response.data["users"]])
        self.assertEqual([u["username"] for u in response.data["pending"]], ["bo"])
        self.assertEqual(response.data["pending"][0]["status"], "sent")
        # Searching still finds them, marked as asked.
        self.assertEqual(self.get(q="bo")[0]["status"], "sent")
        self.assertNotIn("pending", self.client.get(reverse("api-suggested-buddies"), {"q": "bo"}).data)

    def test_inactive_accounts_are_left_out(self) -> None:
        User.objects.filter(username="bo").update(is_active=False)
        self.assertNotIn("bo", [u["username"] for u in self.get()])
        self.assertEqual(self.get(q="bo"), [])

    def test_requires_login(self) -> None:
        self.assertEqual(APIClient().get(reverse("api-suggested-buddies")).status_code, 401)

    def test_random_match_skips_buddies_people_asked_and_inactive_accounts(self) -> None:
        Buddy_Request.objects.create(from_user=self.me, to_user=self.bo)
        Buddy_Request.objects.create(from_user=self.me, to_user=self.ana)
        User.objects.filter(username="cy").update(is_active=False)
        for _ in range(5):
            response = self.client.get(reverse("api-get-random-user"))
            self.assertEqual(response.data, {"details": "No random buddy match."})  # Robbie is a buddy
        dee = self.make_user("dee", "5550206", monthly_xp=0)
        self.assertEqual(self.client.get(reverse("api-get-random-user")).data, {"username": dee.username})


@mock.patch("users.views.send_push_to_user")
class BuddyRequestAuthTest(TestCase):
    """The buddy endpoints act as the signed-in user, never as a username from the body"""

    ENDPOINTS = {
        "send": "api-send-buddy-request",
        "accept": "api-accept-buddy-request",
        "reject": "api-reject-buddy-request",
        "requests": "api-fetch-buddy-request",
        "buddies": "api-fetch-buddy",
        "is_buddy": "api-fetch-buddy-by-username",
    }

    def setUp(self) -> None:
        self.alice, self.alice_client = self.make_user("alice", "5550101")
        self.bob, self.bob_client = self.make_user("bob", "5550102")
        self.carol, self.carol_client = self.make_user("carol", "5550103")

    def make_user(self, username, phone_number):
        user = User.objects.create_user(username=username, email=f"{username}@example.com", password="pass12345")
        UserMeta.objects.create(user=user, firstname=username.title(), lastname="User", age=20, phone_number=phone_number)
        token, _ = Token.objects.get_or_create(user=user)
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION="Token " + token.key)
        return user, client

    def post(self, client, endpoint, data):
        return client.post(reverse(self.ENDPOINTS[endpoint]), data=data, format="json")

    def is_buddy(self, a, b):
        return a.buddy.filter(pk=b.pk).exists()

    # Signed out

    def test_signed_out_is_401_on_every_endpoint(self, _push) -> None:
        bodies = {
            "send": {"from": "alice", "to": "bob"},
            "accept": {"from": "alice", "to": "bob"},
            "reject": {"from": "alice", "to": "bob"},
            "requests": {"user": "bob"},
            "buddies": {"user": "bob"},
            "is_buddy": {"username": "bob", "buddy_username": "alice"},
        }
        Buddy_Request.objects.create(from_user=self.alice, to_user=self.bob)
        self.alice.buddy.add(self.carol)
        self.carol.buddy.add(self.alice)
        for endpoint, body in bodies.items():
            for client in (APIClient(), self.null_auth_client()):
                with self.subTest(endpoint=endpoint, header=client._credentials):
                    response = self.post(client, endpoint, body)
                    self.assertEqual(response.status_code, 401)
        # Nothing changed hands.
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.alice, to_user=self.bob).exists())
        self.assertFalse(self.is_buddy(self.alice, self.bob))
        _push.assert_not_called()

    def null_auth_client(self):
        """What the App Store build (3.0.1) sends: an `Authorization: null` header"""
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION="null")
        return client

    def test_signed_out_reads_still_return_empty_values(self, _push) -> None:
        # The 3.0.1 app reads these fields without checking the status code.
        self.assertEqual(self.post(APIClient(), "requests", {"user": "bob"}).json()["requests"], [])
        self.assertEqual(self.post(APIClient(), "buddies", {"user": "bob"}).json()["requests"], [])
        self.assertIs(self.post(APIClient(), "is_buddy", {"username": "bob", "buddy_username": "a"}).json()["is_buddy"], False)

    # Acting as someone else

    def test_cannot_send_a_request_as_someone_else(self, _push) -> None:
        response = self.post(self.carol_client, "send", {"from": "alice", "to": "bob"})
        self.assertEqual(response.status_code, 403)
        self.assertFalse(Buddy_Request.objects.exists())
        _push.assert_not_called()

    def test_cannot_accept_a_request_sent_to_someone_else(self, _push) -> None:
        Buddy_Request.objects.create(from_user=self.alice, to_user=self.bob)
        response = self.post(self.carol_client, "accept", {"from": "alice", "to": "bob"})
        self.assertEqual(response.status_code, 403)
        # Leaving `to` out acts as carol, who has no request from alice.
        response = self.post(self.carol_client, "accept", {"from": "alice"})
        self.assertEqual(response.status_code, 404)
        # Alice can't accept her own request on bob's behalf either.
        response = self.post(self.alice_client, "accept", {"from": "alice", "to": "bob"})
        self.assertEqual(response.status_code, 403)
        self.assertFalse(self.is_buddy(self.alice, self.bob))
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.alice, to_user=self.bob).exists())

    def test_cannot_reject_a_request_sent_to_someone_else(self, _push) -> None:
        Buddy_Request.objects.create(from_user=self.alice, to_user=self.bob)
        response = self.post(self.carol_client, "reject", {"from": "alice", "to": "bob"})
        self.assertEqual(response.status_code, 403)
        response = self.post(self.carol_client, "reject", {"from": "alice"})
        self.assertEqual(response.status_code, 404)
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.alice, to_user=self.bob).exists())

    def test_cannot_read_someone_elses_requests_or_buddies(self, _push) -> None:
        Buddy_Request.objects.create(from_user=self.alice, to_user=self.bob)
        self.bob.buddy.add(self.carol)
        self.carol.buddy.add(self.bob)
        self.assertEqual(self.post(self.alice_client, "requests", {"user": "bob"}).status_code, 403)
        self.assertEqual(self.post(self.alice_client, "buddies", {"user": "bob"}).status_code, 403)
        response = self.post(self.alice_client, "is_buddy", {"username": "bob", "buddy_username": "carol"})
        self.assertEqual(response.status_code, 403)

    # Acting as yourself, with or without the old body fields

    def test_send_and_accept_with_old_body_fields(self, push) -> None:
        response = self.post(self.alice_client, "send", {"from": "alice", "to": "bob"})
        self.assertEqual(response.data["response"], "Buddy request sent!")
        push.assert_called_once()
        self.assertEqual(self.post(self.bob_client, "requests", {"user": "bob"}).data["requests"], ["alice"])
        response = self.post(self.bob_client, "accept", {"from": "alice", "to": "bob"})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.is_buddy(self.alice, self.bob))
        self.assertTrue(self.is_buddy(self.bob, self.alice))
        self.assertFalse(Buddy_Request.objects.exists())
        response = self.post(self.alice_client, "is_buddy", {"username": "alice", "buddy_username": "bob"})
        self.assertIs(response.data["is_buddy"], True)
        names = [b["username"] for b in self.post(self.alice_client, "buddies", {"user": "alice"}).data["requests"]]
        self.assertEqual(names, ["bob"])

    def test_send_reject_and_read_without_body_usernames(self, _push) -> None:
        self.assertEqual(self.post(self.alice_client, "send", {"to": "bob"}).data["response"], "Buddy request sent!")
        self.assertEqual(self.post(self.bob_client, "requests", {}).data["requests"], ["alice"])
        self.assertEqual(self.post(self.bob_client, "reject", {"from": "alice"}).status_code, 200)
        self.assertFalse(Buddy_Request.objects.exists())
        self.assertFalse(self.is_buddy(self.alice, self.bob))
        self.assertEqual(self.post(self.bob_client, "buddies", {}).data["requests"], [])
        self.assertIs(self.post(self.bob_client, "is_buddy", {"buddy_username": "alice"}).data["is_buddy"], False)

    def test_sending_back_a_pending_request_makes_buddies(self, _push) -> None:
        Buddy_Request.objects.create(from_user=self.alice, to_user=self.bob)
        self.assertEqual(self.post(self.bob_client, "send", {"to": "alice"}).data["response"], "Buddies!")
        self.assertTrue(self.is_buddy(self.alice, self.bob))
        self.assertFalse(Buddy_Request.objects.exists())
