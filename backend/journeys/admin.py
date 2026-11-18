from django.contrib import admin
from django.contrib.admin.options import TabularInline
from .models import *
from .serializers import *

# Register your models here.

# admin.site.register(Quest)
# admin.site.register(Journey)
# admin.site.register(SubmittedQuest)
admin.site.register(SubmittedJourney)


@admin.register(LockedQuest)
class LockedQuestAdmin(admin.ModelAdmin):
    list_display = ('name', 'unlock_price', 'type', 'estimated_time', 'difficulty')
    list_display_links = ('name',)
    list_editable = ('unlock_price',)
    search_fields = ('name', 'description', 'instructions', 'tags__name')
    list_filter = ('type',)
    ordering = ('name',)
    fieldsets = (
        ('Shop pricing', {
            'fields': ('name', 'unlock_price'),
            'description': 'These quests appear in the coin shop until purchased. '
                           'Edit a quest here to update its shop details.',
        }),
        ('Quest content', {
            'fields': ('description', 'instructions', 'explanation', 'survey_question'),
        }),
        ('Classification', {
            'fields': ('type', 'tags', 'estimated_time', 'difficulty'),
        }),
        ('Media and numeric response', {
            'fields': ('media', 'video', 'numeric_description', 'numeric_unit'),
        }),
    )

@admin.register(SubmittedQuest)
class SubmittedQuestAdmin(admin.ModelAdmin):
    list_display = ('name', 'description', 'journey', 'order',
                    'media', 'survey_question', 'estimated_time', 'difficulty', 'approved', 'for_main', 'email', 'user_name')
    list_filter = ('approved', )
    readonly_fields = ('for_main', )
    search_fields = ('name', 'description', 'email', 'user_name')

    ordering = ('name', )
    actions = ('publish_submitted_quests', )

    def publish_submitted_quests(self, request, queryset):
        for submitted_quest in queryset:
            if (submitted_quest.approved and submitted_quest.for_main):
                # Save new quest

                quest_data = {
                    'name': submitted_quest.name,
                    'description': submitted_quest.description,
                    'journey': submitted_quest.journey,
                    'order': submitted_quest.order,
                    'survey_question': submitted_quest.survey_question,
                    'approved': submitted_quest.approved,
                    'email': submitted_quest.email,
                    'user_name': submitted_quest.user_name,
                    'tags': [],
                    'instructions': submitted_quest.instructions,
                }

                media_link = submitted_quest.media

                if media_link:
                    quest_data['media'] = media_link

                quest_serializer = QuestSerializer(data=quest_data)

                if quest_serializer.is_valid():
                    quest_serializer.save()
                else:
                    print(quest_serializer.errors)

    publish_submitted_quests.short_description = "Publish selected submitted quests if approved"


@admin.register(Quest)
class QuestModel(admin.ModelAdmin):
    list_display = ('name', 'description')


class JourneyQuestsInline(TabularInline):
    model = JourneyQuests
    extra = 1


@admin.register(Journey)
class JourneyModel(admin.ModelAdmin):
    list_display = ('name', 'description', 'tag_list')
    inlines = (JourneyQuestsInline,)
    exclude = ('id',)

    # This function minimizes queries for fetching tags
    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related('tags')

    # This function allows the tags of a journey to be displayed
    # on the journey admin view page
    def tag_list(self, obj):
        return u", ".join(tag.name for tag in obj.tags.all())
