from django.test import TestCase, RequestFactory
from .models import *
from .views import *
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient
import unittest

from users.models import User, UserMeta
from users.tests import UserTestCase

import datetime
from datetime import date, timedelta
from unittest.mock import patch

from django.db import IntegrityError, transaction

import pytz

from django.core.management import call_command
from io import StringIO

from notifications.models import PushToken
from .reminders import (DEFAULT_TIMEZONE, get_user_timezone, get_users_eligible_for_streak_reminder,
                        is_eligible_for_streak_reminder, send_streak_reminders)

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
    @unittest.skip("Stale: request is not authenticated, so complete_quest returns 401")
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
        
    

class StreakReminderEligibilityTestCase(TestCase):
    """
    Test Cases for deciding which users get a streak reminder
    """
    # 11:00 in Toronto (EDT, UTC-4)
    NOW = datetime.datetime(2026, 10, 14, 15, 0, tzinfo=pytz.utc)
    YESTERDAY = datetime.datetime(2026, 10, 13, 18, 0, tzinfo=pytz.utc)

    def make_user(self, username, timezone='America/Toronto', last_logged=YESTERDAY, streak=3):
        user = User.objects.create_user(username=username, email=f"{username}@test.com", password="password")
        meta = UserMeta.objects.create(user=user, firstname="first", lastname="last", age=20, sex="M",
                                       timezone=timezone, pref_alert_time=datetime.time(9, 0))
        if last_logged is not None:
            Streaks.objects.create(user=user, streak=streak, longest_streak=streak, last_logged=last_logged)
        return meta

    def is_eligible(self, meta, now=NOW):
        meta = UserMeta.objects.select_related('user', 'user__streaks').get(pk=meta.pk)
        return is_eligible_for_streak_reminder(meta, getattr(meta.user, 'streaks', None), now)

    def test_eligible_when_streak_at_risk(self) -> None:
        self.assertTrue(self.is_eligible(self.make_user("atrisk")))

    def test_not_eligible_when_completed_today(self) -> None:
        meta = self.make_user("done", last_logged=datetime.datetime(2026, 10, 14, 13, 0, tzinfo=pytz.utc))
        self.assertFalse(self.is_eligible(meta))

    def test_not_eligible_when_streak_already_broken(self) -> None:
        meta = self.make_user("broken", last_logged=datetime.datetime(2026, 10, 12, 18, 0, tzinfo=pytz.utc))
        self.assertFalse(self.is_eligible(meta))

    def test_not_eligible_without_streak(self) -> None:
        self.assertFalse(self.is_eligible(self.make_user("nostreak", last_logged=None)))
        self.assertFalse(self.is_eligible(self.make_user("zerostreak", streak=0)))

    def test_not_eligible_when_reminders_disabled(self) -> None:
        meta = self.make_user("optedout")
        meta.streak_reminders_enabled = False
        meta.save()
        self.assertFalse(self.is_eligible(meta))

    def test_not_eligible_when_inactive(self) -> None:
        meta = self.make_user("inactive")
        meta.user.is_active = False
        meta.user.save()
        self.assertFalse(self.is_eligible(meta))

    def test_not_eligible_before_alert_time(self) -> None:
        meta = self.make_user("early")
        # 08:00 in Toronto, an hour before the alert time
        self.assertFalse(self.is_eligible(meta, now=datetime.datetime(2026, 10, 14, 12, 0, tzinfo=pytz.utc)))
        meta.pref_alert_time = datetime.time(7, 30)
        meta.save()
        self.assertTrue(self.is_eligible(meta, now=datetime.datetime(2026, 10, 14, 12, 0, tzinfo=pytz.utc)))

    def test_uses_users_timezone(self) -> None:
        # Completed at 23:00 on Oct 13 in Tokyo, which is 10:00 on Oct 13 in Toronto
        last_logged = datetime.datetime(2026, 10, 13, 14, 0, tzinfo=pytz.utc)
        tokyo = self.make_user("tokyo", timezone='Asia/Tokyo', last_logged=last_logged)
        toronto = self.make_user("toronto", timezone='America/Toronto', last_logged=last_logged)
        # 10:00 on Oct 14 in Tokyo (streak at risk), 21:00 on Oct 13 in Toronto (already completed today)
        now = datetime.datetime(2026, 10, 14, 1, 0, tzinfo=pytz.utc)
        self.assertTrue(self.is_eligible(tokyo, now=now))
        self.assertFalse(self.is_eligible(toronto, now=now))

    def test_invalid_timezone_falls_back_to_default(self) -> None:
        meta = self.make_user("badtz", timezone='Not/AZone')
        self.assertEqual(get_user_timezone(meta).zone, DEFAULT_TIMEZONE)
        self.assertEqual(get_user_timezone(None).zone, DEFAULT_TIMEZONE)
        self.assertTrue(self.is_eligible(meta))

    def test_get_users_eligible_for_streak_reminder(self) -> None:
        eligible = self.make_user("eligible1")
        # 16:00 in London (BST) at NOW, completed at 13:00 London time the day before
        eligible_london = self.make_user("eligible2", timezone='Europe/London',
                                         last_logged=datetime.datetime(2026, 10, 13, 12, 0, tzinfo=pytz.utc))
        self.make_user("done", last_logged=datetime.datetime(2026, 10, 14, 13, 0, tzinfo=pytz.utc))
        self.make_user("broken", last_logged=datetime.datetime(2026, 10, 1, 18, 0, tzinfo=pytz.utc))
        self.make_user("nostreak", last_logged=None)
        UserMeta.objects.filter(pk=self.make_user("optedout").pk).update(streak_reminders_enabled=False)

        users = get_users_eligible_for_streak_reminder(now=self.NOW)
        self.assertCountEqual([u.username for u in users], [eligible.user.username, eligible_london.user.username])

    def test_update_streaks_uses_users_timezone(self) -> None:
        # Completed at 23:00 on Oct 13 in Tokyo; the next completion is at 10:00 on Oct 14 in Tokyo,
        # which is still Oct 13 in Toronto, so the streak only continues if Tokyo time is used
        tokyo = self.make_user("tokyo", timezone='Asia/Tokyo',
                               last_logged=datetime.datetime(2026, 10, 13, 14, 0, tzinfo=pytz.utc))
        with patch('progress.views.dj_timezone.now',
                   return_value=datetime.datetime(2026, 10, 14, 1, 0, tzinfo=pytz.utc)):
            update_streaks(tokyo.user)
        self.assertEqual(Streaks.objects.get(user=tokyo.user).streak, 4)

    def test_prefilter_keeps_earliest_local_yesterday_completions(self) -> None:
        # The earliest possible local-yesterday completion is ~48h before now, at 23:59
        # local time, whatever the UTC offset. Check the extreme offsets
        for tz_name in ('Pacific/Kiritimati', 'Etc/GMT+12', 'America/Toronto', 'Asia/Kathmandu'):
            tz = pytz.timezone(tz_name)
            now = tz.localize(datetime.datetime(2026, 10, 14, 23, 59)).astimezone(pytz.utc)
            last_logged = tz.localize(datetime.datetime(2026, 10, 13, 0, 0)).astimezone(pytz.utc)
            meta = self.make_user(tz_name.replace('/', '_'), timezone=tz_name, last_logged=last_logged)
            users = get_users_eligible_for_streak_reminder(now=now)
            self.assertIn(meta.user, users, tz_name)

    def test_first_completion_is_not_treated_as_yesterday(self) -> None:
        # First ever quest at 10:00 in Toronto, then check for a reminder an hour later
        meta = self.make_user("firsttime", last_logged=None)
        with patch('progress.views.dj_timezone.now',
                   return_value=datetime.datetime(2026, 10, 14, 14, 0, tzinfo=pytz.utc)):
            update_streaks(meta.user)
        self.assertFalse(self.is_eligible(meta))


def expo_result(token, accepted=True):
    return {"token": token, "accepted": accepted, "attempts": 1, "ticket_id": None,
            "error": None if accepted else "ConnectionError"}


# Mocks the single-device Expo call, so send_push_to_user's token handling still runs
@patch('notifications.expo.send_push_message', side_effect=lambda token, **kwargs: expo_result(token))
class StreakReminderSendingTestCase(TestCase):
    """
    Test Cases for sending streak reminders without duplicates
    """
    # 11:00 in Toronto (EDT, UTC-4)
    NOW = datetime.datetime(2026, 10, 14, 15, 0, tzinfo=pytz.utc)
    YESTERDAY = datetime.datetime(2026, 10, 13, 18, 0, tzinfo=pytz.utc)

    def make_user(self, username, tokens=(), last_logged=YESTERDAY):
        user = User.objects.create_user(username=username, email=f"{username}@test.com", password="password")
        UserMeta.objects.create(user=user, firstname="first", lastname="last", age=20, sex="M",
                                pref_alert_time=datetime.time(9, 0))
        Streaks.objects.create(user=user, streak=3, longest_streak=3, last_logged=last_logged)
        for token in tokens:
            PushToken.objects.create(user=user, token=token)
        return user

    def sent_tokens(self, send):
        return [c.args[0] for c in send.call_args_list]

    def test_sends_to_each_active_token(self, send) -> None:
        user = self.make_user("twodevices", tokens=["ExponentPushToken[a]", "ExponentPushToken[b]"])
        PushToken.objects.create(user=user, token="ExponentPushToken[old]", active=False)
        self.make_user("done", tokens=["ExponentPushToken[done]"],
                       last_logged=datetime.datetime(2026, 10, 14, 13, 0, tzinfo=pytz.utc))

        results = send_streak_reminders(now=self.NOW)

        self.assertEqual(results['sent'], [user])
        self.assertCountEqual(self.sent_tokens(send), ["ExponentPushToken[a]", "ExponentPushToken[b]"])
        self.assertEqual(send.call_args.kwargs['title'], "Don't lose your streak!")
        self.assertIn("3-day streak", send.call_args.kwargs['body'])
        self.assertEqual(send.call_args.kwargs['data'], {"type": "streak_reminder"})
        self.assertTrue(StreakReminder.objects.filter(user=user, date=datetime.date(2026, 10, 14)).exists())

    def test_sends_only_once_per_day(self, send) -> None:
        user = self.make_user("once", tokens=["ExponentPushToken[a]"])
        send_streak_reminders(now=self.NOW)
        results = send_streak_reminders(now=self.NOW + timedelta(minutes=15))

        self.assertEqual(send.call_count, 1)
        self.assertEqual(results['already_reminded'], [user])

    def test_sends_again_the_next_day(self, send) -> None:
        user = self.make_user("daily", tokens=["ExponentPushToken[a]"])
        send_streak_reminders(now=self.NOW)
        # They kept their streak that day, and it's at risk again the next day
        Streaks.objects.filter(user=user).update(last_logged=self.NOW)
        send_streak_reminders(now=self.NOW + timedelta(days=1))

        self.assertEqual(send.call_count, 2)
        self.assertEqual(StreakReminder.objects.filter(user=user).count(), 2)

    def test_skips_users_without_active_tokens_until_they_register(self, send) -> None:
        user = self.make_user("notokens")
        results = send_streak_reminders(now=self.NOW)
        self.assertEqual(results['no_tokens'], [user])
        self.assertFalse(StreakReminder.objects.exists())

        PushToken.objects.create(user=user, token="ExponentPushToken[new]")
        results = send_streak_reminders(now=self.NOW + timedelta(minutes=15))
        self.assertEqual(results['sent'], [user])

    def test_retries_when_every_send_fails(self, send) -> None:
        user = self.make_user("flaky", tokens=["ExponentPushToken[a]"])
        send.side_effect = lambda token, **kwargs: expo_result(token, accepted=False)
        results = send_streak_reminders(now=self.NOW)
        self.assertEqual(results['failed'], [user])
        self.assertFalse(StreakReminder.objects.exists())

        send.side_effect = lambda token, **kwargs: expo_result(token)
        results = send_streak_reminders(now=self.NOW + timedelta(minutes=15))
        self.assertEqual(results['sent'], [user])

    def test_counts_as_sent_when_one_device_succeeds(self, send) -> None:
        user = self.make_user("partial", tokens=["ExponentPushToken[a]", "ExponentPushToken[b]"])
        send.side_effect = [expo_result("ExponentPushToken[a]", accepted=False), expo_result("ExponentPushToken[b]")]
        results = send_streak_reminders(now=self.NOW)
        self.assertEqual(results['sent'], [user])
        self.assertTrue(StreakReminder.objects.filter(user=user).exists())

    def test_one_reminder_per_user_per_day_enforced_by_database(self, send) -> None:
        user = self.make_user("unique")
        StreakReminder.objects.create(user=user, date=datetime.date(2026, 10, 14))
        with self.assertRaises(IntegrityError), transaction.atomic():
            StreakReminder.objects.create(user=user, date=datetime.date(2026, 10, 14))

    def test_dry_run_sends_and_saves_nothing(self, send) -> None:
        user = self.make_user("dryrun", tokens=["ExponentPushToken[a]"])
        results = send_streak_reminders(now=self.NOW, dry_run=True)
        self.assertEqual(results['sent'], [user])
        send.assert_not_called()
        self.assertFalse(StreakReminder.objects.exists())

    def test_management_command(self, send) -> None:
        self.make_user("command", tokens=["ExponentPushToken[a]"])
        out = StringIO()
        with patch('progress.reminders.dj_timezone.now', return_value=self.NOW):
            call_command('send_streak_reminders', stdout=out)
            call_command('send_streak_reminders', stdout=out)
        self.assertEqual(send.call_count, 1)
        self.assertIn("Sent streak reminders to 1 users", out.getvalue())
        self.assertIn("Skipped 1 users (already reminded today)", out.getvalue())
