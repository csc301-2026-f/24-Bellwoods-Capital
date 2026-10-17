'''
Streak reminder eligibility.

A user is eligible for a streak reminder when:
    - they have streak reminders turned on and an active account
    - their streak is at risk: their last completed quest was yesterday in their own
      timezone, so they haven't completed one today and will lose the streak if they don't
    - their preferred alert time (UserMeta.pref_alert_time) has passed today in their timezone

Sending reminders, and making sure each user only gets one per day, is the scheduler's job.
'''
from datetime import timedelta

import pytz
from django.utils import timezone as dj_timezone

from users.models import UserMeta

DEFAULT_TIMEZONE = 'America/Toronto'


def get_user_timezone(user_meta):
    '''
    Returns the tzinfo for a user's saved timezone, falling back to the default
    if the user has no metadata or the saved name isn't a valid IANA timezone.
    '''
    name = getattr(user_meta, 'timezone', None) or DEFAULT_TIMEZONE
    try:
        return pytz.timezone(name)
    except pytz.UnknownTimeZoneError:
        return pytz.timezone(DEFAULT_TIMEZONE)


def is_streak_at_risk(streak, user_tz, now=None):
    '''
    True if the user has a streak that ends unless they complete a quest today.
    False if they have no streak, already completed a quest today, or the streak is already broken.
    '''
    if streak is None or streak.last_logged is None or streak.streak < 1:
        return False
    now = now or dj_timezone.now()
    today = now.astimezone(user_tz).date()
    return streak.last_logged.astimezone(user_tz).date() == today - timedelta(days=1)


def is_reminder_time(user_meta, user_tz, now=None):
    '''True if the user's preferred alert time has passed today in their timezone.'''
    now = now or dj_timezone.now()
    return now.astimezone(user_tz).time() >= user_meta.pref_alert_time


def is_eligible_for_streak_reminder(user_meta, streak, now=None):
    if not user_meta.streak_reminders_enabled or not user_meta.user.is_active:
        return False
    user_tz = get_user_timezone(user_meta)
    return is_streak_at_risk(streak, user_tz, now) and is_reminder_time(user_meta, user_tz, now)


def get_users_eligible_for_streak_reminder(now=None):
    '''Returns the users who should be sent a streak reminder right now.'''
    now = now or dj_timezone.now()
    # Narrows down the candidates before the per-user timezone checks. In any timezone,
    # the start of local yesterday is at most ~49 hours before now (48h, plus 1h on a DST
    # change), so a 3-day cutoff can't exclude an eligible user whatever their UTC offset
    candidates = UserMeta.objects.filter(
        streak_reminders_enabled=True,
        user__is_active=True,
        user__streaks__streak__gte=1,
        user__streaks__last_logged__gte=now - timedelta(days=3),
    ).select_related('user', 'user__streaks')
    return [meta.user for meta in candidates
            if is_eligible_for_streak_reminder(meta, meta.user.streaks, now)]
