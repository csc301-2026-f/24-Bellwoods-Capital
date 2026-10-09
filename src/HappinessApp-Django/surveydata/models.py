from django.db import models

from users.models import *
from survey.models import *


class SurveyFeedback(models.Model):
    """ An object that represents the survey data collected from a user.

        Instance Attributes:
        - user: the user this feedback is collected from
        - survey: the survey this feedback is being asked for
        - survey_question: the survey question this feedback is garned from
        - survey_answer: the answer to the survey question being asked
        - submit_time: when the survey question was answered by the user    
    """
    # If the user, survey or survey_question itself is deleted, so is the resultant information
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    survey = models.ForeignKey(Survey, on_delete=models.CASCADE)
    survey_question = models.ForeignKey(SurveyQuestion, on_delete=models.CASCADE)

    # By default, users are allowed to leave survey questions unanswered
    survey_answer = models.TextField(null=True, blank=True)
    submit_time = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = (('user', 'survey','survey_question', 'submit_time'),)
