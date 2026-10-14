from django.contrib import admin

# Register your models here.
from questdata.models import *

admin.site.register(QuestFeedback)
admin.site.register(SubmittedQuestFeedback)
