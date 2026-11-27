from rest_framework import status, generics
from rest_framework.generics import get_object_or_404
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response

from achievements.models import AchievementPrototype
from achievements.models import AchievementPrototypes
from achievements.models import AchievementType, Achievement
from achievements.serializers import AchievementSerializer
from progress.models import Streaks
from users.models import UserMeta, User


def achievements_for(user: User, user_statistics: UserMeta) -> list:
    """All achievements with user's progress toward each one (user_statistics is their UserMeta).
    Used for your own Achievements screen (GetAllAchievements) and for someone's profile
    (fetch_user_by_username in users/views.py).
    """
    all_achievements = []

    # Streak objects don't exist until this user does their first quest
    streaks_obj = Streaks.objects.filter(user=user)
    if streaks_obj.exists():
        streaks_obj = streaks_obj.first()
    else:
        streaks_obj = None

    achievement_prototypes: list[AchievementPrototype] = AchievementPrototypes().get_achievement_prototypes()

    for prototype in achievement_prototypes:
        full_achievement = None
        if prototype.achievement_type == AchievementType.NUM_QUESTS_COMPLETED:
            # The relevant progress tracker is UserStatistics.num_quests_completed
            full_achievement = Achievement(prototype, user_statistics.num_quests_completed)
        elif prototype.achievement_type == AchievementType.STREAK_ACHIEVED:
            # The relevant progress tracker is Streaks.longest_streak
            if streaks_obj is not None:
                full_achievement = Achievement(prototype, streaks_obj.longest_streak)
            else:
                full_achievement = Achievement(prototype, 0)
        elif prototype.achievement_type == AchievementType.BUDDIES:
            full_achievement = Achievement(prototype, user.buddies.count())
        elif prototype.achievement_type == AchievementType.EXP_LEVEL:
            full_achievement = Achievement(prototype, user_statistics.level)

        assert full_achievement is not None

        serialized_achievement = AchievementSerializer(full_achievement)

        all_achievements.append(serialized_achievement.data)

    return all_achievements


# Create your views here.
class GetAllAchievements(generics.ListAPIView):
    def get(self, request, *args, **kwargs) -> Response:
        print("Getting all Achievements")
        # Goal: return all achievements and their progress for the current user

        # UserMeta objects are created upon user registration, so
        # if one doesn't exist, something went horribly wrong
        user_statistics = get_object_or_404(UserMeta, user=self.request.user)

        all_achievements = achievements_for(self.request.user, user_statistics)
        for achievement in all_achievements:
            print(f"Sending achievement: {JSONRenderer().render(achievement)}")

        return Response(data=all_achievements, status=status.HTTP_200_OK)
