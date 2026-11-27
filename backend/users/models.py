from datetime import time

from django.db import models
from django.contrib.auth.models import AbstractUser
from journeys.models import Journey, Quest, SubmittedQuest, HistoricalQuest, HistoricalJourney, SubmittedJourney, LockedQuest, AIGeneratedUserQuest

# Allows users to be taggable
from taggit.managers import TaggableManager
from taggit.models import Tag
from django.contrib.postgres.fields import ArrayField

class UserTagScore(models.Model):
    # tag =  models.SlugField(unique=True)
    tag = models.ForeignKey(Tag, on_delete=models.CASCADE)
    score = models.FloatField(default=0)
    count = models.IntegerField(default=0)

# Create your models here.
class User(AbstractUser):
    username = models.CharField(max_length=100, unique=True)
    email = models.CharField(max_length=100, unique=True)
    password = models.CharField(max_length=100)
    buddy = models.ManyToManyField("User", blank=True, related_name="buddies")
    active_journeys = models.ManyToManyField(Journey, related_name="journey", blank=True)
    active_subjourneys = models.ManyToManyField(SubmittedJourney, related_name="submitted_journey", blank=True)
    expo_token = models.TextField(blank=True, null=True)
    # Apple's user id ("sub"). Later sign-ins often omit the email, so this is how we find the account.
    apple_user_id = models.CharField(max_length=255, unique=True, null=True, blank=True)
    tag_scores = models.ManyToManyField(UserTagScore)
    unlocked_quests = models.ManyToManyField(LockedQuest, related_name="owners", blank=True)
    hidden_quests = models.ManyToManyField(Quest, related_name="hidden_by", blank=True)

    # for playlist feature, each user can have a list of quests
    # playlist = models.ManyToManyField(Quest, blank=True)

class Playlist_Object(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    time_added = models.DateTimeField()
    loop = models.IntegerField(default=1)
    # loop was designed to allow for duplicates in a nice way. However we decided not to use it. You can change this if you like.

class User_Playlist_Object(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(SubmittedQuest, on_delete=models.CASCADE)
    time_added = models.DateTimeField()
    loop = models.IntegerField(default=1)

class Journey_Playlist_Object(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    journey = models.ForeignKey(Journey, on_delete=models.CASCADE)
    time_added = models.DateTimeField()
    loop = models.IntegerField(default=1)

class JourneyLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    journey = models.ForeignKey(Journey, on_delete=models.CASCADE)
    last_log = models.DateField(auto_now=True)

class QuestLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    last_log = models.DateField(auto_now=True)

class SubmittedQuestLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(SubmittedQuest, on_delete=models.CASCADE)
    last_log = models.DateField(auto_now=True)

class AIGeneratedUserQuestLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(AIGeneratedUserQuest, on_delete=models.CASCADE)
    last_log = models.DateField(auto_now=True)

class ProfileVisibility(models.TextChoices):
    """Who can see a profile's level, stats and achievements (name, photo, pronouns and bio are always shown)."""
    PUBLIC = "public", "Everyone"
    BUDDIES = "buddies", "Buddies"
    ONLY_ME = "only_me", "Only me"

class UserMeta(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    profile_picture = models.ImageField(upload_to='assets/profile_pics/', blank=True, null=True)
    pending_email = models.EmailField(max_length=100, blank=True, null=True)
    firstname = models.TextField()
    lastname = models.TextField()
    age = models.IntegerField()
    sex = models.CharField(max_length=1)
    pronouns = ArrayField(models.CharField(max_length=10), size=4, default=list, blank=True)
    bio = models.TextField(blank=True, null=True)
    profile_visibility = models.CharField(max_length=10, choices=ProfileVisibility.choices,
                                          default=ProfileVisibility.PUBLIC)
    pref_alert_time = models.TimeField(auto_now=False, auto_now_add=False,
                                       default=time(hour=9, minute=0, second=0))
    # IANA timezone name (e.g. "America/Toronto") that pref_alert_time and streak days are measured in
    timezone = models.CharField(max_length=64, default='America/Toronto')
    streak_reminders_enabled = models.BooleanField(default=True)
    num_quests_completed = models.IntegerField(default=0)
    level = models.IntegerField(default=1)
    monthly_xp = models.IntegerField(default=0)
    xp_carryover = models.IntegerField(default=0)
    last_month_xp = models.IntegerField(default=0)
    last_reset = models.DateTimeField(null=True, blank=True)
    phone_number = models.CharField(max_length=15, blank=True, null=True, unique=True)
    coins = models.IntegerField(default=0)

    # Allows tags to be added onto this user
    # Currently, these tags are used to define user interests
    interests = TaggableManager()

    def get_level_xp_requirement(self) -> int:
        '''
        Returns the required XP to level up to the next level.
        '''
        return 100

class Buddy_Request(models.Model):
    from_user = models.ForeignKey(
        User, related_name = 'from_user', on_delete=models.CASCADE)
    to_user = models.ForeignKey(
        User, related_name='to_user', on_delete=models.CASCADE)

# class UserPlaylist(models.Model):
#     # A custom playlist called 'Your quests'
#     user = models.ManyToManyField(User, on_delete=models.CASCADE)
#     quest = models.ForeignKey(Quest, on_delete=models.CASCADE)

