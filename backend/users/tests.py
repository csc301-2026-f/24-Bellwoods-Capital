from django.test import TestCase, RequestFactory
from .views import *
from .models import *
from journeys.models import Quest, Journey
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient
from rest_framework.test import APITestCase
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

    def test_delete_playlist_quest_returns_json_success(self) -> None:
        quest = Quest.objects.create(name='Test quest', description='A test quest')
        Playlist_Object.objects.create(user=self.user, quest=quest, time_added=datetime.now())

        response = self.client.delete(
            reverse('api-delete-playlist-quest', args=[quest.id]),
            data={'is_user_quest': False},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'Success': 'successfully removed'})
        self.assertFalse(Playlist_Object.objects.filter(user=self.user, quest=quest).exists())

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

    def test_registration_reports_duplicate_email_field(self) -> None:
        response = self.client.post(reverse('api-user-register'), {
            'firstname': 'Sam',
            'lastname': 'Lee',
            'username': 'anotheruser',
            'email': 'TEST.EMAIL@gmail.com',
            'password': 'p@$$w0rd',
            'age': 23,
            'sex': 'M',
        }, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['field'], 'email')
        self.assertIn('already registered', response.data['response'])

    def test_email_availability_finds_duplicate_without_case_sensitivity(self) -> None:
        response = self.client.get(reverse('api-user-check-email'), {'email': 'TEST.EMAIL@gmail.com'})

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data['available'])
        self.assertEqual(response.data['field'], 'email')

    def test_email_availability_accepts_new_email(self) -> None:
        response = self.client.get(reverse('api-user-check-email'), {'email': 'new.person@example.com'})

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['available'])

    def test_email_availability_rejects_invalid_format(self) -> None:
        response = self.client.get(reverse('api-user-check-email'), {'email': 'not-an-email'})

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data['available'])
        self.assertEqual(response.data['response'], 'Enter a valid email address.')

    def test_registration_reports_duplicate_username_field_ignoring_case(self) -> None:
        response = self.client.post(reverse('api-user-register'), {
            'firstname': 'Sam',
            'lastname': 'Lee',
            'username': 'USERNAME',
            'email': 'new.person@example.com',
            'password': 'p@$$w0rd',
            'age': 23,
            'sex': 'M',
        }, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['field'], 'username')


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


class BuddyRequestApiTest(APITestCase):
    """Tests for the authenticated buddy request endpoints."""

    def setUp(self) -> None:
        self.sender = User.objects.create_user(username="buddy_sender", email="sender@buddy.test", password="pass12345")
        self.recipient = User.objects.create_user(username="buddy_recipient", email="recipient@buddy.test", password="pass12345")
        self.other_user = User.objects.create_user(username="buddy_other", email="other@buddy.test", password="pass12345")
        self.client.force_authenticate(user=self.sender)

    def send_request(self, data):
        return self.client.post(reverse("api-send-buddy-request"), data=data, format="json")

    def accept_request(self, sender=None):
        return self.client.post(reverse("api-accept-buddy-request"), data={"from": sender or self.sender.username}, format="json")

    def decline_request(self, sender=None):
        return self.client.post(reverse("api-reject-buddy-request"), data={"from": sender or self.sender.username}, format="json")

    def test_send_uses_authenticated_sender_and_creates_one_request(self) -> None:
        response = self.send_request({"to": self.recipient.username, "from": self.other_user.username})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], "sent")
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).exists())
        self.assertFalse(Buddy_Request.objects.filter(from_user=self.other_user).exists())

    def test_send_rejects_invalid_recipient_cases_without_creating_request(self) -> None:
        cases = [({}, 400, "invalid_request"), ({"to": "missing_buddy"}, 404, "no_such_user"),
                 ({"to": self.sender.username}, 400, "same_user")]
        for data, status, code in cases:
            with self.subTest(data=data):
                response = self.send_request(data)
                self.assertEqual(response.status_code, status)
                self.assertEqual(response.data["code"], code)
        self.assertFalse(Buddy_Request.objects.exists())

    def test_repeat_send_returns_pending_without_duplicate(self) -> None:
        self.send_request({"to": self.recipient.username})
        response = self.send_request({"to": self.recipient.username})
        self.assertEqual(response.data["code"], "already_pending")
        self.assertEqual(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).count(), 1)

    def test_send_to_existing_buddy_reports_existing_relationship(self) -> None:
        self.sender.buddy.add(self.recipient)
        response = self.send_request({"to": self.recipient.username})
        self.assertEqual(response.data["code"], "already_buddies")
        self.assertFalse(Buddy_Request.objects.exists())

    def test_reciprocal_requests_create_mutual_buddy_relationship(self) -> None:
        Buddy_Request.objects.create(from_user=self.recipient, to_user=self.sender)
        response = self.send_request({"to": self.recipient.username})
        self.assertEqual(response.data["code"], "now_buddies")
        self.assertTrue(self.sender.buddy.filter(pk=self.recipient.pk).exists())
        self.assertTrue(self.recipient.buddy.filter(pk=self.sender.pk).exists())
        self.assertFalse(Buddy_Request.objects.filter(from_user=self.recipient, to_user=self.sender).exists())

    def test_request_is_saved_when_push_notification_fails(self) -> None:
        with mock.patch("users.views.send_push_to_user", side_effect=RuntimeError("push unavailable")):
            response = self.send_request({"to": self.recipient.username})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], "sent")
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).exists())

    def test_send_and_inbox_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        send_response = self.send_request({"to": self.recipient.username})
        inbox_response = self.client.post(reverse("api-fetch-buddy-request"), data={}, format="json")
        self.assertEqual(send_response.status_code, 401)
        self.assertEqual(inbox_response.status_code, 401)

    def test_inbox_only_returns_requests_for_authenticated_user(self) -> None:
        Buddy_Request.objects.create(from_user=self.sender, to_user=self.recipient)
        Buddy_Request.objects.create(from_user=self.other_user, to_user=self.sender)

        response = self.client.post(reverse("api-fetch-buddy-request"), data={"user": self.recipient.username}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["requests"], [self.other_user.username])

        self.client.force_authenticate(user=self.recipient)
        response = self.client.post(reverse("api-fetch-buddy-request"), data={"user": self.sender.username}, format="json")
        self.assertEqual(response.data["requests"], [self.sender.username])

    def test_only_recipient_can_accept_request(self) -> None:
        Buddy_Request.objects.create(from_user=self.sender, to_user=self.recipient)
        self.client.force_authenticate(user=self.other_user)
        response = self.accept_request()
        self.assertEqual(response.status_code, 404)
        self.assertFalse(self.sender.buddy.filter(pk=self.other_user.pk).exists())
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).exists())

        self.client.force_authenticate(user=self.recipient)
        response = self.accept_request()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], "accepted")
        self.assertTrue(self.sender.buddy.filter(pk=self.recipient.pk).exists())
        self.assertTrue(self.recipient.buddy.filter(pk=self.sender.pk).exists())
        self.assertFalse(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).exists())

    def test_accepting_stale_request_returns_controlled_result(self) -> None:
        response = self.accept_request()
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["code"], "request_not_found")

    def test_only_recipient_can_decline_request_and_repeat_is_stale(self) -> None:
        Buddy_Request.objects.create(from_user=self.sender, to_user=self.recipient)
        self.client.force_authenticate(user=self.other_user)
        response = self.decline_request()
        self.assertEqual(response.status_code, 404)
        self.assertTrue(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).exists())

        self.client.force_authenticate(user=self.recipient)
        response = self.decline_request()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["code"], "rejected")
        self.assertFalse(Buddy_Request.objects.filter(from_user=self.sender, to_user=self.recipient).exists())
        response = self.decline_request()
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["code"], "request_not_found")

    def test_unknown_request_sender_returns_no_such_user(self) -> None:
        response = self.accept_request("missing_buddy")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.data["code"], "no_such_user")

    def test_relationship_endpoint_reports_each_profile_state(self) -> None:
        endpoint = reverse("api-fetch-buddy-relationship")
        self.assertEqual(self.client.post(endpoint, {"buddy_username": self.recipient.username}, format="json").data["status"], "none")

        Buddy_Request.objects.create(from_user=self.sender, to_user=self.recipient)
        self.assertEqual(self.client.post(endpoint, {"buddy_username": self.recipient.username}, format="json").data["status"], "outgoing")

        Buddy_Request.objects.all().delete()
        Buddy_Request.objects.create(from_user=self.recipient, to_user=self.sender)
        self.assertEqual(self.client.post(endpoint, {"buddy_username": self.recipient.username}, format="json").data["status"], "incoming")

        self.sender.buddy.add(self.recipient)
        self.assertEqual(self.client.post(endpoint, {"buddy_username": self.recipient.username}, format="json").data["status"], "buddies")

    def test_relationship_endpoint_requires_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        response = self.client.post(reverse("api-fetch-buddy-relationship"), {"buddy_username": self.recipient.username}, format="json")
        self.assertEqual(response.status_code, 401)


class BuddyDiscoveryApiTest(APITestCase):
    """Tests for paginated buddy search and batched contact matching."""

    def setUp(self) -> None:
        self.viewer = User.objects.create_user(username="discovery_viewer", email="viewer@buddy.test", password="pass12345")
        self.viewer_meta = UserMeta.objects.create(user=self.viewer, firstname="Taylor", lastname="Viewer", age=25,
                                                   sex="X", phone_number="5550000")
        self.client.force_authenticate(user=self.viewer)
        self.search_url = reverse("api-buddy-candidates")
        self.contacts_url = reverse("api-match-buddy-contacts")

    def make_person(self, username, firstname, lastname, phone_number):
        user = User.objects.create_user(username=username, email=f"{username}@buddy.test", password="pass12345")
        UserMeta.objects.create(user=user, firstname=firstname, lastname=lastname, age=25, sex="X",
                                phone_number=phone_number)
        return user

    def test_search_returns_identity_and_relationship_without_buddies_or_viewer(self) -> None:
        none = self.make_person("search_none", "Morgan", "North", "5550001")
        incoming = self.make_person("search_incoming", "Morgan", "West", "5550002")
        outgoing = self.make_person("search_outgoing", "Morgan", "South", "5550003")
        buddy = self.make_person("search_buddy", "Morgan", "East", "5550004")
        Buddy_Request.objects.create(from_user=incoming, to_user=self.viewer)
        Buddy_Request.objects.create(from_user=self.viewer, to_user=outgoing)
        self.viewer.buddy.add(buddy)

        response = self.client.get(self.search_url, {"q": "Morgan"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item["username"]: item["relationship"] for item in response.data["results"]},
            {none.username: "none", incoming.username: "incoming", outgoing.username: "outgoing"},
        )
        item = next(item for item in response.data["results"] if item["username"] == none.username)
        self.assertEqual(item["name"], "Morgan North")
        self.assertIn("profile_picture", item)

    def test_search_matches_username_and_full_display_name_case_insensitively(self) -> None:
        person = self.make_person("quiet_username", "Robin", "Bluebird", "5550010")

        by_username = self.client.get(self.search_url, {"q": "QUIET_USER"})
        by_name = self.client.get(self.search_url, {"q": "robin blue"})
        by_phone = self.client.get(self.search_url, {"q": "5550010"})

        self.assertEqual([row["username"] for row in by_username.data["results"]], [person.username])
        self.assertEqual([row["username"] for row in by_name.data["results"]], [person.username])
        self.assertEqual(by_phone.data["results"], [])

    def test_search_has_stable_pages_and_reports_next_page(self) -> None:
        people = [self.make_person(f"page_user_{index:02}", "Page", "Person", f"556{index:04}") for index in range(4)]

        first = self.client.get(self.search_url, {"q": "Page Person", "page": 1, "page_size": 2})
        second = self.client.get(self.search_url, {"q": "Page Person", "page": 2, "page_size": 2})

        first_names = [row["username"] for row in first.data["results"]]
        second_names = [row["username"] for row in second.data["results"]]
        self.assertEqual(first_names, sorted(person.username for person in people)[:2])
        self.assertEqual(second_names, sorted(person.username for person in people)[2:])
        self.assertEqual(first.data["next_page"], 2)
        self.assertIsNone(second.data["next_page"])

    def test_search_rejects_invalid_pagination_and_requires_authentication(self) -> None:
        invalid = self.client.get(self.search_url, {"q": "x", "page": "invalid"})
        self.assertEqual(invalid.status_code, 400)
        self.client.force_authenticate(user=None)
        unauthenticated = self.client.get(self.search_url, {"q": "x"})
        self.assertEqual(unauthenticated.status_code, 401)

    def test_contact_match_returns_only_registered_accounts_and_relationship_states(self) -> None:
        none = self.make_person("contact_none", "Contact", "None", "15550001")
        incoming = self.make_person("contact_incoming", "Contact", "Incoming", "15550002")
        outgoing = self.make_person("contact_outgoing", "Contact", "Outgoing", "15550003")
        buddy = self.make_person("contact_buddy", "Contact", "Buddy", "15550004")
        Buddy_Request.objects.create(from_user=incoming, to_user=self.viewer)
        Buddy_Request.objects.create(from_user=self.viewer, to_user=outgoing)
        self.viewer.buddy.add(buddy)

        response = self.client.post(self.contacts_url, {"phone_numbers": ["+1 (555) 0001", "15550002", "15550003",
                                                                             "15550004", "15559999", "5550000"]}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            {item["username"]: item["relationship"] for item in response.data["results"]},
            {none.username: "none", incoming.username: "incoming", outgoing.username: "outgoing"},
        )
        self.assertNotIn(buddy.username, [item["username"] for item in response.data["results"]])
        self.assertNotIn("phone_number", response.data["results"][0])

    def test_contact_match_rejects_invalid_batches_and_requires_authentication(self) -> None:
        too_many = self.client.post(self.contacts_url, {"phone_numbers": ["123"] * 1001}, format="json")
        self.assertEqual(too_many.status_code, 400)
        invalid = self.client.post(self.contacts_url, {"phone_numbers": "123"}, format="json")
        self.assertEqual(invalid.status_code, 400)
        self.client.force_authenticate(user=None)
        unauthenticated = self.client.post(self.contacts_url, {"phone_numbers": []}, format="json")
        self.assertEqual(unauthenticated.status_code, 401)
        
