from django.db import models

# Class required for the tagging system
from taggit.managers import TaggableManager

# Create your models here.
class Quest(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField() # Old descriptions field - can delete when Robbie is done editing
    media = models.ImageField(upload_to='assets', blank=True)
    video = models.URLField(max_length=200, blank=True)
    survey_question = models.TextField(null=True, blank=True)
    estimated_time = models.IntegerField(null=True, blank=True)
    difficulty = models.IntegerField(null=True, blank=True)
    tags = TaggableManager()
    numeric_description = models.CharField(max_length=100, blank=True, null=True)
    numeric_unit = models.CharField(max_length=10, blank=True, null=True)
    instructions = models.TextField(default='placeholder') # Summary of instructions for quest
    explanation = models.TextField(default='explanation') # Explanation of purpose of quest

    def __str__(self):
        return self.name


class Journey(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    media = models.ImageField(upload_to='assets', blank=True)
    video = models.URLField(max_length=200, blank=True)
    quests = models.ManyToManyField(
        Quest, related_name="quests", through="JourneyQuests")

    # Allows Journeys to become "Taggable"
    tags = TaggableManager()

    def __str__(self):
        return self.name


class JourneyQuests(models.Model):
    journey = models.ForeignKey(Journey, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    order = models.IntegerField(default=1)

    class Meta:
        ordering = ['order',]
        db_table = "journeys_journey_quests"
        unique_together = ['journey', 'quest', 'order']

    def __unicode__(self):
        return self.quest.name + " is a member of " + self.journey.name + (" in position %d" % self.order)


class SubmittedJourney(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    approved = models.BooleanField(default=False)
    media = models.ImageField(upload_to='assets', blank=True)
    email = models.CharField(max_length=100)
    user_name = models.CharField(max_length=100)

    def __str__(self):
        return self.name


class SubmittedQuest(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    journey = models.ForeignKey(SubmittedJourney, related_name="submitted_quests",
                                on_delete=models.CASCADE, blank=True, null=True)
    order = models.IntegerField(blank=True, null=True)
    media = models.ImageField(upload_to='assets', blank=True, null=True)
    survey_question = models.TextField(null=True, blank=True)
    estimated_time = models.IntegerField(null=True, blank=True)
    difficulty = models.IntegerField(null=True, blank=True)
    approved = models.BooleanField(default=False)
    for_main = models.BooleanField(default=False)
    email = models.CharField(max_length=100)
    user_name = models.CharField(max_length=100)
    numeric_description = models.CharField(max_length=100, blank=True, null=True)
    numeric_unit = models.CharField(max_length=10, blank=True, null=True)
    is_shared = models.BooleanField(default=False)
    instructions = models.TextField(default='placeholder') # Summary of instructions for quest
    explanation = models.TextField(default='explanation') # Explanation of purpose of quest

    def __str__(self):
        return self.name

