from rest_framework import serializers
from .models import UserMeta
from taggit.serializers import (TagListSerializerField,
                                TaggitSerializer)

class UserMetaSerializer(TaggitSerializer, serializers.ModelSerializer):

    interests = TagListSerializerField()
    level_xp_requirement = serializers.IntegerField(source='get_level_xp_requirement', read_only=True)

    class Meta:
        model = UserMeta
        fields = ['id', 'firstname', 'lastname', 'age', 'sex', 'interests', 'level', 'xp_carryover',
                  'level_xp_requirement', 'phone_number']
        read_only_fields = ['level', 'xp_carryover', 'level_xp_requirement']

