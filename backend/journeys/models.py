from PIL.ImageStat import Global
from django.apps import apps
from django.contrib.contenttypes.models import ContentType
from django.contrib.contenttypes.fields import GenericForeignKey
from django.db import IntegrityError, models, transaction
from django.core.validators import MinValueValidator
from rest_framework.exceptions import ValidationError
#from users.models import User
import django.forms as forms
from pydantic import BaseModel, Field
from typing import List, Optional
from django.utils.translation import gettext_lazy as _
# Class required for the tagging system
from taggit.managers import TaggableManager

DEFAULT_TYPE_LABEL = "DF"
BUILTIN_TYPE_LABEL = "BI"

class AccessibleBy(models.IntegerChoices):
    """
    NOT a Django model.
    A class that represents accessibility of quests.
    """
    EVERYONE = 1
    FRIENDS = 2
    PRIVATE = 3




# Class required for the tagging system
from taggit.managers import TaggableManager

class QuestType(models.TextChoices):
    """
    The "type" of a quest, used primarily in the recommendation algorithm.
    Define more types as they are decided. They will be exposed by an api anyway, so the frontend doesn't
    have to worry about it (Except for Builtin, which is only intended for quests that are in the
    app by default). The recommendation algorithm will recommend builtin quests, but it will place
    higher emphasis on them.
    """
    # Define more types as they are decided. They will be exposed by an api anyway, so the frontend doesn't
    # have to worry about it (Except for Builtin, which is only intended for quests that are in the
    # app by default). The recommendation algorithm will recommend builtin quests, but it will place
    # lower emphasis on them.

    BUILTIN = BUILTIN_TYPE_LABEL, _("Builtin")

    DEFAULT = DEFAULT_TYPE_LABEL, _("Default")

    ADVENTURE = "AV", _("Adventure")

    RELAXATION = "RX", _("Relaxation")

    DIGITAL_DETOX = "DD", _("Digital Detox")

    MOVEMENT = "MV", _("Movement")

    MINDFULNESS = "MF", _("Mindfulness")

    EVALUATION = "EV", _("Evaluation")




def convert_label_to_type_key(label):
    for key, value in QuestType.choices:
        if value == label:
            return key

    raise ValueError("Unknown label")
def get_all_quest_types():
    types = []

    for val in QuestType.labels:
        if val != "Builtin" and val != "Default":
            types.append(val)
    return types
# Create your models here.

class AbstractQuest(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField() # Old descriptions field - can delete when Robbie is done editing
    media = models.ImageField(upload_to='assets', blank=True, null=True)
    type = models.CharField(choices=QuestType.choices, default=QuestType.BUILTIN, max_length=2)
    survey_question = models.TextField(null=True, blank=True)
    estimated_time = models.IntegerField(null=True, blank=True)
    difficulty = models.IntegerField(null=True, blank=True)
    numeric_description = models.CharField(max_length=100, blank=True, null=True)
    numeric_unit = models.CharField(max_length=10, blank=True, null=True)
    instructions = models.TextField(default='placeholder') # Summary of instructions for quest
    explanation = models.TextField(default='explanation') # Explanation of purpose of quest
    def __str__(self):
        return str(self.name)

    class Meta:
        abstract = True

class AbstractHistory(models.Model):
    user = models.ForeignKey('users.User', on_delete=models.CASCADE)
    favourite = models.BooleanField(default=False)
    completed = models.BooleanField(default = False)
    class Meta:
        abstract = True

class Quest(AbstractQuest):
    video = models.URLField(max_length=200, blank=True)
    type = models.CharField(choices=QuestType.choices, default=QuestType.BUILTIN, max_length=2)
    tags = TaggableManager()

class LockedQuest(AbstractQuest):
    video = models.URLField(max_length=200, blank=True)
    tags = TaggableManager()
    unlock_price = models.IntegerField(
        default=0,
        verbose_name="Price (coins)",
        validators=[MinValueValidator(0)],
        help_text="Coins required to unlock this quest in the shop. "
                  "Use a whole number of 0 or more; 0 allows a free unlock. "
                  "Price changes apply to future purchases only.",
    )

    class Meta:
        verbose_name = "coin-purchasable quest"
        verbose_name_plural = "coin-purchasable quests"

class HistoricalQuest(AbstractHistory):
    """
    A Quest model that is directly tied to the user.
    """
    # Since this can represent a Quest or a SubmittedQuest we will use a
    # GenericForeignKey. Django does not allow using the AbstractQuest directly
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    quest_id = models.PositiveIntegerField()
    quest = GenericForeignKey('content_type', 'quest_id')
    def clean(self):
        allowed_models = ['quest', 'submittedquest']
        if self.content_type.model not in allowed_models:
            raise ValidationError("Invalid model used for content.")

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    class Meta:
        unique_together = ('user', 'content_type', 'quest_id')

class GlobalJourneyID(models.Model):
    """ Model that ensures unique IDs for journeys and submittedjourneys. """
    id = models.AutoField(primary_key=True)
    used_in = models.CharField(max_length=30)

class AbstractJourney(models.Model):
    id = models.IntegerField(primary_key=True,editable=False)
    name = models.CharField(max_length=100)
    description = models.TextField()
    media = models.ImageField(upload_to='assets', blank=True, null=True)
    # Note: quests field have to be defined separately in the sub-classes since
    # Journey model needs to have the "through" parameter set.
    def save(self,*args, **kwargs):
        if not self.id:
        # Try looking for a unique ID. This method is awful but we don't want to mess with
        # migrations at this stage after getting them cleaned up.
        # new note: This can probably be simplified to line self.id = GlobalJourneyID.objects.create(used_in=self.__class__.__name__).id
        # not 100% sure, sort of too late in the course to try doing this.
            for _ in range(0,999):
                try:
                    with transaction.atomic():
                        global_id = GlobalJourneyID.objects.create(used_in=self.__class__.__name__)
                        self.id = global_id.id
                        break
                except IntegrityError:
                    # Very unlikely unless there's a race condition or manual insert
                    continue
        else:
            GlobalJourneyID.objects.get_or_create(id=self.id, defaults={'used_in': self.__class__.__name__})
        super().save(*args, **kwargs)

    def __str__(self):
        return str(self.name)

    class Meta:
        abstract = True

class Journey(AbstractJourney):
    # Allows Journeys to become "Taggable"
    tags = TaggableManager()
    video = models.URLField(max_length=200, blank=True)
    quests = models.ManyToManyField(
        Quest, related_name="journey_quests", through="JourneyQuests")

class HistoricalJourney(AbstractHistory):
    """
    A Journey model that is directly tied to the user.
    """
    # Since this can represent a Journey or a SubmittedJourney we will use a
    # GenericForeignKey.
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    journey_id = models.PositiveIntegerField()
    journey = GenericForeignKey('content_type', 'journey_id')

    def clean(self):
        allowed_models = ['journey', 'submittedjourney']
        if self.content_type.model not in allowed_models:
            raise ValidationError("Invalid model used for content.")

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    class Meta:
        unique_together = ('user', 'content_type', 'journey_id')

class JourneyQuests(models.Model):
    journey = models.ForeignKey(Journey, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    order = models.IntegerField(default=1)

    class Meta:
        ordering = ['order',]
        db_table = "journeys_journey_quests"
        unique_together = ['journey', 'quest', 'order']

    def __unicode__(self):
        return self.quest.name + " is a member of " + self.journey.name + (" in position %d" % self.order)

# ============= User Submissions ===============

class SubmittedJourney(AbstractJourney):

    quests = models.ManyToManyField(
        Quest, related_name="submittedjourney_quests")
    approved = models.BooleanField(default=False)
    email = models.CharField(max_length=100)
    for_main = models.BooleanField(default=False)
    user_name = models.CharField(max_length=100)
    created_by = models.ForeignKey('users.User',null=True, blank=True, on_delete=models.CASCADE)
    # if created_by is null then it was a "built-in" quest (i.e in the app).
    access = models.IntegerField(choices=AccessibleBy.choices, default=AccessibleBy.PRIVATE)

class SubmittedJourneyQuests(models.Model):
    journey = models.ForeignKey(SubmittedJourney, on_delete=models.CASCADE)
    quest = models.ForeignKey(Quest, on_delete=models.CASCADE)
    order = models.IntegerField(default=1)

    class Meta:
        ordering = ['order',]
        db_table = "submittedjourneys_journey_quests"
        unique_together = ['journey', 'quest', 'order']

    def __unicode__(self):
        return self.quest.name + " is a member of " + self.journey.name + (" in position %d" % self.order)

class SubmittedQuest(AbstractQuest):
    journey = models.ForeignKey(SubmittedJourney, related_name="submitted_quests",
                                on_delete=models.CASCADE, blank=True, null=True)
    order = models.IntegerField(blank=True, null=True)
    approved = models.BooleanField(default=False)
    for_main = models.BooleanField(default=False)
    type = models.CharField(choices=QuestType.choices, default=QuestType.DEFAULT, max_length=2)
    email = models.CharField(max_length=100)
    user_name = models.CharField(max_length=100)
    is_shared = models.BooleanField(default=False)
    created_by = models.ForeignKey('users.User',null=True, blank=True, on_delete=models.CASCADE)
    # if created_by is null then it was a "built-in" quest (i.e in the app).
    access = models.IntegerField(choices=AccessibleBy.choices, default=AccessibleBy.PRIVATE)

    def __str__(self):
        return str(self.name)

# ============= AI Generated User Quests ===============

class SingularAIOutput(BaseModel):
    name: str
    description: str
    estimated_time: int
    instructions: str
    explanation: str
    difficulty: int = Field(ge=1, le=10)
    media: Optional[str] = None

class AIOutputList(BaseModel):
    results: List[SingularAIOutput]

class AIGeneratedUserQuest(AbstractQuest):
    user_name = models.CharField(max_length=100)
    active = models.BooleanField(default=True)
    generated_date = models.DateTimeField(auto_now=True)


"""
class SubmittedQuestTypePreference(models.model):

    # A reverse relationship, a "preferences" parameter is now accessible from SubmittedQuest
    submitted_quest = models.ForeignKey(SubmittedQuest, on_delete=models.CASCADE, related_name="preferences")

    type = models.CharField(choices=QuestType, max_length=2)

    class Meta:
        ordering = ['submitted_quest', 'type']
        unique_together = ['submitted_quest', 'type']
"""



class QuestFilteringForm(forms.Form):
    min_estimated_time = forms.IntegerField(required=False)
    max_estimated_time = forms.IntegerField(required=False)
    min_difficulty = forms.IntegerField(required=False)
    max_difficulty = forms.IntegerField(required=False)
    name_contains = forms.CharField(required=False)
    desc_contains = forms.CharField(required=False)
    quest_types = forms.MultipleChoiceField(choices=QuestType.choices, required=False)

    # These can be added later, right now we have no way of tracking them
    # favourited = forms.BooleanField(required=False)
    # completed = forms.BooleanField(required=False)

