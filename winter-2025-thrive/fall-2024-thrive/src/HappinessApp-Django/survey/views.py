from django.shortcuts import redirect, render
from rest_framework import status

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import *
from .serializers import *

@api_view(['GET', 'POST'])
@permission_classes(())
def surveys(request):
    """ This view determines the response for ALL survey objects based on
    whether it's given a GET or POST request.
    """
    # If this is a 'GET' request, we create the json object of all
    # survey data, and return it in response
    if request.method == "GET":

        # Obtain a list of all survey objects that exist
        lst = Survey.objects.all()
        jsonObj = []

        for survey in lst:
            # For each survey, obtain it's list of survey questions
            question_list = survey.questions.all()

            # Create an instance of a survey question and survey seralizer
            Qserializer = SurveyQuestionSerializer(question_list, many=True)
            data = SurveySerializer(instance = survey).data

            # Pass the serialized survey questions into the question list of this survey object
            data['questions'] = Qserializer.data

            # Add the seralized survey to our json object before the next iteration
            jsonObj.append(data)

        # The get request is returned with a response that includes our json object of survey data
        return Response(jsonObj)

    # Else, if this is a post request
    else:

        # Create an instance of a survey serializer which includes the 
        # information to be updated within the request parameter
        serializer = SurveySerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

        return Response(serializer.data)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes(())
def survey(request, sid):
    """ This view determines the response for a single survey object identified by it's sid.
    Response is based on whether it's given a GET, PUT or DELETE request.
    """
    if request.method == "GET":
        
        # Obtain the survey object that has the corresponding survey id, create it's serializer
        survey = Survey.objects.get(id=sid)
        survey_serializer = SurveySerializer(instance = survey)

        # obtain all survey questions and create survey question serializer
        lst = survey.questions.all()
        Qserializer = SurveyQuestionSerializer(lst, many=True)

        data = survey_serializer.data
        data['questions'] = Qserializer.data

        return Response(data)

    elif request.method == "PUT":

        # Obtain the survey object that has the corresponding survey id, create it's serializer
        survey = Survey.objects.get(id=sid)
        serializer = SurveySerializer(instance = survey, data=request.data)

        if serializer.is_valid():
            serializer.save()
        
        return Response(serializer.data)

    elif request.method == "DELETE":
        
        # Obtain the survey object that has the corresponding survey id
        survey = Survey.objects.get(id=sid)

        # Create the seralized version of this survey object
        deleted = SurveySerializer(instance = survey).data

        # Delete this object and return
        survey.delete()

        return Response(deleted)


@api_view(['GET', 'POST'])
@permission_classes(())
def questions(request, sid):
    """ This view determines the response for ALL survey questions in a survey object.
    """
    if request.method == "GET":

        # Obtain the survey object with the corresponding sid and create a 
        # survey question serializer based upon it
        survey = Survey.objects.get(id = sid)
        lst = survey.questions.all()
        serializer = SurveyQuestionSerializer(lst, many=True)

        return Response(serializer.data)

    else:
        # Otherise, create a new survey question, then save and serialize it
        q = SurveyQuestion(question=request.data["question"])
        q.save()
        serializer = SurveyQuestionSerializer(instance=q)

        return Response(serializer.data)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes(())
def question(request, *args, **kwargs):
    """ Given the question id of a survey question, this view determines
    the response based on whether the it is given a GET, PUT or DELETE request.
    """
    # Note: usually qid would be listed as a parameter of this view, however there
    # is a slight bug that does not allow this function to work without providing the sid of the
    # survey this question belongs to - which is uneccesary information for this function to work.
    # As such, the parameters `*arg, **kwargs` are used as a temporary fix to obtain the qid without 
    # running into an error. 
    qid = kwargs.get('qid')

    # Obtain the survey question with id, qid
    q = SurveyQuestion.objects.get(id=qid)

    if request.method == "GET":
        # Serialize q and return it
        Qserializer = SurveyQuestionSerializer(instance=q)

        return Response(Qserializer.data)

    elif request.method == "PUT":
        # Using q, create and save a new serialization.
        serializer = SurveyQuestionSerializer(instance=q, data=request.data)
        if serializer.is_valid():
            serializer.save()

        return Response(serializer.data)

    elif request.method == "DELETE":
        # Delete this survey question instance
        deleted = SurveyQuestionSerializer(instance=q).data
        q.delete()

        return Response(deleted)
