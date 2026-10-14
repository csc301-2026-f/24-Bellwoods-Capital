from django.urls import path
from .views import *

urlpatterns = [
    path('download/', download, name="api-questdata-download"),
    path('getHistory/', get_history, name="api-questdata-gethistory"),

    # Paths for Statistic Calls
    path('get-most-frequent-quests/<int:count>', 
        Statistics.get_most_frequent_quests, name="api-questdata-get-most-frequent-quests"),
    path('get-most-frequent-quests/<int:count>/<int:days>',
        Statistics.get_most_frequent_quests_within, name="api-questdata-get-most-frequent-quests-within"),
    path('get-avg-rating/',
        Statistics.get_avg_rating, name="api-questdata-get-avg-rating"),
    path('get-recommendations-for-user/<int:limit>', get_recommendations_for_user,
         name="api-questdata-get-recommendations-for-user"),
]
