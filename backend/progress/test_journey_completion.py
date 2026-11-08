"""Journey completion is confirmed only once, after every required quest."""
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APITestCase

from journeys.models import Journey, SubmittedJourney, Quest
from progress.models import Progress, SubmittedProgress
from users.models import UserMeta


class JourneyCompletionTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username='journey-test', email='journey@test.invalid')
        self.client.force_authenticate(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION='Token test-token')
        self.first = Quest.objects.create(name='First', difficulty=1)
        self.last = Quest.objects.create(name='Last', difficulty=1)

    def make_journey(self, submitted=False, empty=False):
        model = SubmittedJourney if submitted else Journey
        journey = model.objects.create(name='Test journey')
        if not empty:
            journey.quests.add(self.first, self.last)
        active = self.user.active_subjourneys if submitted else self.user.active_journeys
        active.add(journey)
        progress = SubmittedProgress if submitted else Progress
        return journey, active, progress

    def check(self, journey):
        response = self.client.get(reverse('api-progress-getCompletedJourneys', args=[journey.pk]))
        self.assertEqual(response.status_code, 200)
        return response.json()['response']

    def test_missing_or_skipped_required_quests_do_not_complete_either_kind(self):
        for submitted in (False, True):
            with self.subTest(submitted=submitted):
                journey, active, progress = self.make_journey(submitted)
                self.assertEqual(self.check(journey), 'false')
                progress.objects.create(user=self.user, journey=journey, quest=self.first, progress=1)
                self.assertEqual(self.check(journey), 'false')
                progress.objects.create(user=self.user, journey=journey, quest=self.last, progress=0)
                self.assertEqual(self.check(journey), 'false')
                self.assertTrue(active.filter(pk=journey.pk).exists())

    def test_final_required_quest_confirms_once_and_refresh_does_not_replay(self):
        for submitted in (False, True):
            with self.subTest(submitted=submitted):
                journey, active, progress = self.make_journey(submitted)
                for quest in (self.first, self.last):
                    progress.objects.create(user=self.user, journey=journey, quest=quest, progress=1)
                self.assertEqual(self.check(journey), 'true')
                self.assertFalse(active.filter(pk=journey.pk).exists())
                self.assertFalse(progress.objects.filter(user=self.user, journey=journey).exists())
                self.assertEqual(self.check(journey), 'false')

    def test_empty_or_inactive_journeys_do_not_emit_a_completion(self):
        for submitted in (False, True):
            with self.subTest(submitted=submitted):
                journey, active, progress = self.make_journey(submitted, empty=True)
                self.assertEqual(self.check(journey), 'false')
                journey.quests.add(self.first)
                progress.objects.create(user=self.user, journey=journey, quest=self.first, progress=1)
                active.remove(journey)
                self.assertEqual(self.check(journey), 'false')

    def test_another_users_completed_progress_does_not_complete_my_journey(self):
        other = get_user_model().objects.create_user(username='other', email='other@test.invalid')
        for submitted in (False, True):
            with self.subTest(submitted=submitted):
                journey, active, progress = self.make_journey(submitted)
                for quest in (self.first, self.last):
                    progress.objects.create(user=other, journey=journey, quest=quest, progress=1)
                self.assertEqual(self.check(journey), 'false')

    def test_submitting_the_final_quest_then_checking_confirms_completion(self):
        UserMeta.objects.create(user=self.user, firstname='Test', lastname='User', age=25, sex='O')
        for submitted in (False, True):
            with self.subTest(submitted=submitted):
                journey, active, progress = self.make_journey(submitted)
                progress.objects.create(user=self.user, journey=journey, quest=self.first, progress=1)
                self.assertEqual(self.check(journey), 'false')
                response = self.client.post(reverse('api-progress-completeQuest', args=[self.last.pk]), {
                    'jid': journey.pk, 'answer': 'Finished', 'feeling_rating': 5,
                    'quest_rating': 5, 'survey_answer': '',
                }, format='json')
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()['Success'], 'Success')
                self.assertEqual(self.check(journey), 'true')
                self.assertEqual(self.check(journey), 'false')
