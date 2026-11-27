from rest_framework import serializers
from .models import ProfileVisibility, UserMeta
from journeys.serializers import SubmittedQuestSerializer
from taggit.serializers import (TagListSerializerField,
                                TaggitSerializer)

class UserMetaSerializer(TaggitSerializer, serializers.ModelSerializer):

    interests = TagListSerializerField()
    level_xp_requirement = serializers.IntegerField(source='get_level_xp_requirement', read_only=True)
    profile_picture = serializers.SerializerMethodField()
    # App builds from before the three privacy levels read is_private to show their switch
    is_private = serializers.SerializerMethodField()

    class Meta:
        model = UserMeta
        fields = ['id', 'profile_picture', 'firstname', 'lastname', 'age', 'sex', 'interests', 'level', 'xp_carryover',
                  'level_xp_requirement', 'phone_number', 'pronouns', 'bio', 'profile_visibility', 'is_private', 'monthly_xp','last_month_xp','last_reset']
        read_only_fields = ['level', 'xp_carryover', 'level_xp_requirement']

    def get_profile_picture(self, obj):
        request = self.context.get('request')
        if obj.profile_picture and request:
            return obj.profile_picture.url
        return None

    def get_is_private(self, obj):
        return obj.profile_visibility != ProfileVisibility.PUBLIC


class UserProfileSerializer(serializers.Serializer):
    public_quests = serializers.ListField(child=SubmittedQuestSerializer())
