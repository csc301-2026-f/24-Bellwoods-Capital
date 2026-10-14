from django.test import SimpleTestCase
from django.urls import reverse, resolve
from survey.views import *

class TestUrls(SimpleTestCase):

    # Test to ensure the url path for api-surveys is resolved
    def test_api_surveys_url_is_resolved(self):
        url = reverse('api-surveys')
        self.assertEquals(resolve(url).func, surveys)

    # Test to ensure the url path for the api-survey page is resolved
    def test_api_survey_url_is_resolved(self):
        url = reverse('api-survey', args=[1])
        self.assertEquals(resolve(url).func, survey)
    
    # Test to ensure the url path for the api-questions page is resolved
    def test_api_questions_url_is_resolved(self):
        url = reverse('api-questions', args=[1])
        self.assertEquals(resolve(url).func, questions)

    # Test to ensure the url path for the api-question page is resolved
    # Note that it currently does not work due to a slight bug

    # def test_api_question_url_is_resolved(self):
    #     url = reverse('api-question', args=[1], kwargs={'qid': 1})
    #     self.assertEquals(resolve(url).func, question)
    