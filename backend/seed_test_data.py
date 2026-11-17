from datetime import timedelta
from django.utils import timezone
from django.db.models import Q
from journeys.models import Quest, Journey, JourneyQuests
from questdata.models import QuestFeedback
from users.models import Buddy_Request, User, UserMeta

# Test accounts: testuser1 and testuser2 plus accounts for each add buddy flow.
test_accounts = [
    ("testuser1", "Test", "testuser1", None),
    ("testuser2", "Test", "testuser2", None),
    ("buddy_sender", "Buddy", "Sender", "Sends buddy requests for accept, decline, and reply tests."),
    ("buddy_accept", "Buddy", "Accept", "Accepts a request from buddy_sender."),
    ("buddy_decline", "Buddy", "Decline", "Declines a request from buddy_sender."),
    ("buddy_reply", "Buddy", "Reply", "Sends a request back to buddy_sender to test reciprocal buddying."),
]
buddy_test_usernames = [account[0] for account in test_accounts[2:]]
buddy_users = []
for name, firstname, lastname, bio in test_accounts:
    if not User.objects.filter(username=name).exists():
        u = User.objects.create_user(username=name, email=f"{name}@example.com", password="testpass123")
        UserMeta.objects.create(user=u, firstname=firstname, lastname=lastname, age=20, sex="M", bio=bio or "")
    elif name in buddy_test_usernames:
        u = User.objects.get(username=name)
        u.set_password("testpass123")
        u.save(update_fields=["password"])
        UserMeta.objects.update_or_create(
            user=u,
            defaults={"firstname": firstname, "lastname": lastname, "age": 20, "sex": "M", "bio": bio},
        )
    if name in buddy_test_usernames:
        buddy_users.append(User.objects.get(username=name))

# Reset only the buddy flow accounts so every seed run starts with empty buddy lists and inboxes.
buddy_user_ids = [user.pk for user in buddy_users]
Buddy_Request.objects.filter(Q(from_user_id__in=buddy_user_ids) | Q(to_user_id__in=buddy_user_ids)).delete()
for user in buddy_users:
    user.buddy.clear()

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
