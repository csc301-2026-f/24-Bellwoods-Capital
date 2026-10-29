from datetime import timedelta
from django.utils import timezone
from journeys.models import Quest, Journey, JourneyQuests
from questdata.models import QuestFeedback
from users.models import User, UserMeta

# Test accounts
for name in ["testuser1", "testuser2"]:
    if not User.objects.filter(username=name).exists():
        u = User.objects.create_user(username=name, email=f"{name}@example.com", password="testpass123")
        UserMeta.objects.create(user=u, firstname="Test", lastname=name, age=20, sex="M")

# Test quests: (name, minutes, difficulty)
specs = [
    ("TEST Quick Easy (3 min, diff 2)", 3, 2),
    ("TEST Medium Medium (10 min, diff 5)", 10, 5),
    ("TEST Long Hard (20 min, diff 8)", 20, 8),
    ("TEST Short Hard (4 min, diff 9)", 4, 9),
    ("TEST No Time or Difficulty", None, None),
]
quests = {}
for name, minutes, diff in specs:
    q, _ = Quest.objects.get_or_create(
        name=name,
        defaults=dict(description="Test quest", estimated_time=minutes, difficulty=diff,
                      instructions="Test instructions", explanation="Test explanation"),
    )
    quests[name] = q

# A journey holding two of the quests; the rest count as "Others"
journey = Journey.objects.filter(name="TEST Journey").first()
if journey is None:
    journey = Journey(name="TEST Journey", description="Test journey")
    journey.save()
for i, name in enumerate(["TEST Quick Easy (3 min, diff 2)", "TEST Long Hard (20 min, diff 8)"], start=1):
    JourneyQuests.objects.get_or_create(journey=journey, quest=quests[name], order=i)

# Completion history for testuser1: 2 hours, 3 days and 20 days ago
user = User.objects.get(username="testuser1")
for name, ago in [
    ("TEST Quick Easy (3 min, diff 2)", timedelta(hours=2)),
    ("TEST Medium Medium (10 min, diff 5)", timedelta(days=3)),
    ("TEST Long Hard (20 min, diff 8)", timedelta(days=20)),
]:
    fb = QuestFeedback.objects.create(user=user, quest=quests[name], answer="test",
                                      quest_rating=5, feeling_rating=5)
    # .update() skips auto_now, so the backdated time sticks
    QuestFeedback.objects.filter(pk=fb.pk).update(submit_time=timezone.now() - ago)

print("Seeded test accounts, quests, journey and history.")
