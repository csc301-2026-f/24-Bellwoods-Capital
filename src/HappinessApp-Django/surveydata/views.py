import csv
from django.http import HttpResponse

from rest_framework.decorators import permission_classes, api_view
from rest_framework.response import Response

from survey.models import SurveyQuestion, Survey
from surveydata.models import SurveyFeedback
from surveydata.serializers import SurveyFeedbackSerializer


@api_view(['GET'])
def get_survey_question_data(request, sq_id):
    """ Given a survey question id (sq_id), return the associated feedback for that question.
    """
    # Obtain the user and survey question associated with the request
    user = request.user
    survey_question = SurveyQuestion.objects.get(id=sq_id)
    data = SurveyFeedback.objects.get(survey_question=survey_question, user=user)

    # If the feedback response exists, serialize and return it
    if data:
        serializer = SurveyFeedbackSerializer(instance=data)
        return Response(serializer.data)

    return Response({"error": "no record found 4"})

@api_view(['POST'])
def set_survey_question_data(request, sq_id):
    """ Given a survey question id (sq_id), set the feedback attributes for that quesiton.
    """
    # Obtain the user, survey question and other associated parameters with the request
    user = request.user
    survey = Survey.objects.get(id=request.data["survey"])
    survey_question = SurveyQuestion.objects.get(id=sq_id)
    survey_answer = request.data["survey_answer"]

    # Create and save this instance of survey data
    SurveyFeedback(user = user,
                   survey = survey,
                   survey_question = survey_question,
                   survey_answer = survey_answer,
                   ).save()
    
    return Response({"Success": "Success"})

@permission_classes(())
def download(request):
    """ View that handles how survey feedback requests are downloaded
    """
    # Check to see if the request is from an authenticated user that is a staff member
    if request.user.is_authenticated and request.user.is_staff:
        
        # Initialize our response type
        response = HttpResponse(content_type='text/csv')

        # The request only returns the name of the user, survey question and answer
        writer = csv.writer(response)
        writer.writerow(
            ['Username', 'Survey', 'Survey Question', 'Survey Answer'])

        for feedback in SurveyFeedback.objects.all():
            writer.writerow((feedback.user.username, feedback.survey, feedback.survey_question,
                             feedback.survey_answer))

        response['Content-Disposition'] = 'attachment; filename="survey_data.csv"'

        return response
    else:
        return HttpResponse('Unauthenticated')
