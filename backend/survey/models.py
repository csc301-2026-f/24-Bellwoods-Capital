from django.db import models


class SurveyQuestion(models.Model):
    """ An object that defines the questions asked within a survey. 

        Instance Attributes:
        - Question: The question that can be asked within a survey.

    The relation representing this question is the following:

        relation SurveyQuestion (
            question: references SurveyQuestion
            primary key (question)
        )
    """
    question = models.CharField(max_length=200)

    def __str__(self):
        return self.question


class Survey(models.Model):
    """ A survey object. Each survey has a name, a description and a
    corresponding list of questions. 

        Instance Attributes:
        - name: the name of this survey
        - description: a description of this survey object
        - questions: a list of questions that are asked by this survey

    The relation representing this Survey is the following:

        relation Survey (
            name: string, references Survey
            description: string
            questions: list references to SurveyQuestions
            primary key (name)
        )
    """
    name = models.CharField(max_length=100)
    description = models.TextField(max_length=300, null=True, blank=True)
    questions = models.ManyToManyField(SurveyQuestion)

    def __str__(self):
        return self.name




