from django.urls import path
from .views import *

urlpatterns = [
    path('download/', download, name="api-surveydata-download"),
    path('get-question-data/<int:sq_id>', get_survey_question_data, name='api-surveydata-get-questiondata'),
    path('set-question-data/<int:sq_id>', set_survey_question_data, name='api-surveydata-set-questiondata'),
]
