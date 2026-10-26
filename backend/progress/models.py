from django.db import models
from django.db.models import Q
from django.core.validators import MaxValueValidator, MinValueValidator

from journeys.models import Quest, Journey, SubmittedJourney
from users.models import User


class ProgressManager(models.Manager):
    """A query manager for the a quest's progress."""

    def get_queryset(self):
        return super().get_queryset()

    # def find_progress(self, desired_quest, parent_journey, owner):
    #     """Returns the progress instance for <user> on quest <desired_quest>
    #     under the journey <parent_journey>."""
    #     progress_queryset = self.get_queryset()
    #     unique_key = Q(quest=desired_quest) & Q(parent_journey) & Q(user=owner)


    #     try:
    #         return progress_queryset.get(unique_key)
    #     except Progress.DoesNotExist:
    #         return None

    def get_completed(self, user):
        """Returns the set of completed quests for a given user."""
        return Progress.objects.filter(user=user, progress=1)

    def get_skipped(self, user):
        """Returns the set of incomplete quests for a given user."""
        return Progress.objects.filter(user=user, progress=0)


class Progress(models.Model):
    """The progress on a journey's quest for a user.

    The relation represented by this quest is the following:

        relation Progress (
            user: references User
            journey: references Journey
            quest: references Quest
            complete_time: datetime
            progress: integer
            primary key (user, journey, quest)
        )

    The progress on a journey's quest is represented by the time when that
    quest was completed, and whether the quest was completed or not through the
    <progress> field, which can be either 1 or 0.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    journey = models.ForeignKey(Journey, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    complete_time = models.DateTimeField(auto_now=True)
    #If you are looking at this with the intention of figuring out how to make Quests repeat,
    #There is a functional version in the Repeating-Quests GitHUb branch.
    progress = models.IntegerField(validators=[MaxValueValidator(1),
                                               MinValueValidator(0)])
    objects = models.Manager()
    manager = ProgressManager()

    # class Meta:
    #     constraints = [
    #         models.UniqueConstraint(
    #             fields=['user', 'quest', 'journey'],
    #             name='unique_progress_per_user_quest_journey'
    #         )
    #     ]

class SubmittedProgress(models.Model):
    """The progress on a user's created journey's quest for a user.

    The relation represented by this quest is the following:

        relation Progress (
            user: references User
            journey: references Journey
            quest: references Quest
            complete_time: datetime
            progress: integer
            primary key (user, journey, quest)
        )

    The progress on a journey's quest is represented by the time when that
    quest was completed, and whether the quest was completed or not through the
    <progress> field, which can be either 1 or 0.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    journey = models.ForeignKey(SubmittedJourney, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    complete_time = models.DateTimeField(auto_now=True)
    #If you are looking at this with the intention of figuring out how to make Quests repeat,
    #There is a functional version in the Repeating-Quests GitHUb branch.
    progress = models.IntegerField(validators=[MaxValueValidator(1),
                                               MinValueValidator(0)])
    objects = models.Manager()
    manager = ProgressManager()

    # class Meta:
    #     constraints = [
    #         models.UniqueConstraint(
    #             fields=['user', 'quest', 'journey'],
    #             name='unique_submitted_progress_per_user_quest_journey'
    #         )
    #     ]

class Streaks(models.Model):
    """Current streak of a user.

    Instance Attributes:
        - user: The current user
        - streak: The number of consecutives days the user completed a quest
        - last logged: The last time a user completed a quest.

    The relation representing this streak is the following:

        relation Streaks (
            user: references User
            streak: integer
            last_logged: datetime
            primary key (user)
        )

    Last logged is the last date the user completed a quest.

    If the user never completed a quest, set the value of last logged to null.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, blank=False, primary_key=True)
    streak = models.IntegerField(validators=[MinValueValidator(0)])
    longest_streak = models.IntegerField(validators=[MinValueValidator(0)], default=0)
    last_logged = models.DateTimeField(null=True)


class StreakReminder(models.Model):
    """A streak reminder sent to a user.

    Instance Attributes:
        - user: The user who was reminded
        - date: The day the reminder was for, in the user's timezone
        - sent_at: When the reminder was sent

    There is at most one reminder per user per day, so the scheduler can't send duplicates.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    date = models.DateField()
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'date'], name='unique_streak_reminder_per_user_per_day')
        ]


class Quest_Score(models.Model):
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    score = models.FloatField(default=0)
    num_times = models.IntegerField(default=0)
