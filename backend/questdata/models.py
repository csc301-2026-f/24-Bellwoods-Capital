from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

# Create your models here.
from journeys.models import *
from users.models import *



class QuestFeedback(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    answer = models.TextField()
    quest_rating = models.IntegerField(validators=[MaxValueValidator(10),
                                                   MinValueValidator(1)])
    feeling_rating = models.IntegerField(validators=[MaxValueValidator(10),
                                                     MinValueValidator(1)])
    survey_answer = models.TextField(null=True, blank=True)
    submit_time = models.DateTimeField(auto_now=True)
    numeric_field = models.IntegerField(blank=True, null=True)
    
    journey = models.ForeignKey(Journey, verbose_name=("journey"), on_delete=models.CASCADE, default=None, null=True)


    class Meta:
        unique_together = (('user', 'quest', 'submit_time'),)

class SubmittedQuestFeedback(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(SubmittedQuest, on_delete=models.CASCADE)
    answer = models.TextField()
    quest_rating = models.IntegerField(validators=[MaxValueValidator(10),
                                                   MinValueValidator(1)])
    feeling_rating = models.IntegerField(validators=[MaxValueValidator(10),
                                                     MinValueValidator(1)])
    survey_answer = models.TextField(null=True, blank=True)
    submit_time = models.DateTimeField(auto_now=True)
    numeric_field = models.IntegerField(blank=True, null=True)

    class Meta:
        unique_together = (('user', 'quest', 'submit_time'),)

class AIGeneratedUserQuestFeedback(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(AIGeneratedUserQuest, on_delete=models.CASCADE)
    answer = models.TextField()
    quest_rating = models.IntegerField(validators=[MaxValueValidator(10),
                                                   MinValueValidator(1)])
    feeling_rating = models.IntegerField(validators=[MaxValueValidator(10),
                                                     MinValueValidator(1)])
    survey_answer = models.TextField(null=True, blank=True)
    submit_time = models.DateTimeField(auto_now=True)
    numeric_field = models.IntegerField(blank=True, null=True)

    class Meta:
        unique_together = (('user', 'quest', 'submit_time'),)        

class QuestCompletion(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)

    completed_count = models.IntegerField(default=1)

    completion_time = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('user', 'quest'),)


class SubmittedQuestCompletion(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(SubmittedQuest, on_delete=models.CASCADE)

    completed_count = models.IntegerField(default=1)

    completion_time = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('user', 'quest'),)

class AIGeneratedUserQuestCompletion(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    quest = models.ForeignKey(AIGeneratedUserQuest, on_delete=models.CASCADE)

    completed_count = models.IntegerField(default=1)

    completion_time = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('user', 'quest'),)


class QuestTypeCompletion(models.Model):
    """
        This class is used mainly for the purposes of the recommendation algorithm, in order
        to track how many quests (and therefore the types of the quests) have been completed per user.
        To not bloat the database too much, a user completing the same type of quest
        multiple times doesn't cause
        multiple QuestTypeCompletion records, and instead it increases the completed_count parameter by 1.

        """
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    type = models.CharField(max_length=2, choices=QuestType.choices, default=QuestType.BUILTIN)
    completed_count = models.IntegerField(default=1)


class UserQuestTypesRelevancyScore(models.Model):
    """
    This class is used to store the relevancy scores of users per the types of quests they have done,
    used in getting the relevancy scores for the recommendation algorithm
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    type = models.CharField(max_length=2, choices=QuestType.choices, default=QuestType.BUILTIN)
    relevancy_score = models.IntegerField(validators=[MinValueValidator(1),], default=1)
