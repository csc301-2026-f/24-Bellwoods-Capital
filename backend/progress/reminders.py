'''
Streak reminder eligibility and sending.

A user is eligible for a streak reminder when:
    - they have streak reminders turned on and an active account
    - their streak is at risk: their last completed quest was yesterday in their own
      timezone, so they haven't completed one today and will lose the streak if they don't
    - their preferred alert time (UserMeta.pref_alert_time) has passed today in their timezone

send_streak_reminders() sends each eligible user at most one reminder per day. It's run
on a schedule by the send_streak_reminders management command.
'''
from datetime import timedelta

import pytz
from django.utils import timezone as dj_timezone

from notifications.expo import send_push_message
from users.models import UserMeta
from .models import StreakReminder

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


def send_streak_reminder(token, streak):
    # TODO: pass a title once Issue 4 adds one to send_push_message
    send_push_message(token,
                      f"Your {streak}-day streak ends tonight. Complete a quest today to keep it going!",
                      {"type": "streak_reminder"})


def send_streak_reminders(now=None, dry_run=False):
    '''
    Sends a streak reminder to every eligible user who hasn't had one today, on each of their
    active devices. Returns the users grouped by outcome: "sent", "already_reminded",
    "no_tokens" and "failed". With dry_run, nothing is sent or saved, and "sent" holds the
    users who would have been sent a reminder.
    '''
    now = now or dj_timezone.now()
    results = {'sent': [], 'already_reminded': [], 'no_tokens': [], 'failed': []}

    for user in get_users_eligible_for_streak_reminder(now):
        today = now.astimezone(get_user_timezone(user.usermeta)).date()
        if StreakReminder.objects.filter(user=user, date=today).exists():
            results['already_reminded'].append(user)
            continue

        # Users without a registered device are checked again on the next run,
        # in case they register one later today
        tokens = list(user.expo_push_tokens.filter(active=True).values_list('token', flat=True))
        if not tokens:
            results['no_tokens'].append(user)
            continue

        if dry_run:
            results['sent'].append(user)
            continue

        # Claim today's reminder before sending, so overlapping runs can't both send one
        reminder, created = StreakReminder.objects.get_or_create(user=user, date=today)
        if not created:
            results['already_reminded'].append(user)
            continue

        delivered = False
        for token in tokens:
            try:
                send_streak_reminder(token, user.streaks.streak)
                delivered = True
            except Exception as e:
                print(f"Sending streak reminder to {user.username} failed:", e)

        if delivered:
            results['sent'].append(user)
        else:
            # Nothing went out, so release the claim and let the next run try again
            reminder.delete()
            results['failed'].append(user)

    return results
