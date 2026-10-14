from django.contrib import admin
from .models import *

class UserMetaInline(admin.StackedInline):
    model = UserMeta
    can_delete = False

class UserAdmin(admin.ModelAdmin):
    inlines = (UserMetaInline,)

@admin.register(UserTagScore)
class UserTags(admin.ModelAdmin):
    list_display = ('tag', 'score', 'count')

    

admin.site.register(User, UserAdmin)