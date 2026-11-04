from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from journeys.models import LockedQuest, Quest
from users.models import User, UserMeta


class ShopPurchaseTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="shopper", email="shopper@example.com", password="testpass")
        self.meta = UserMeta.objects.create(
            user=self.user, firstname="Test", lastname="Shopper",
            age=20, sex="O", coins=500)
        self.normal = Quest.objects.create(
            name="Normal quest", description="Normal", difficulty=2)
        self.paid = LockedQuest.objects.create(
            pk=self.normal.pk, name="Paid quest", description="Paid",
            difficulty=4, unlock_price=100)
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def purchase(self):
        return self.client.post(reverse("api-unlock-quest"), {"quest": self.paid.pk})

    def test_purchase_moves_quest_from_shop_to_featured(self):
        response = self.purchase()

        self.assertEqual(response.status_code, 200)
        self.meta.refresh_from_db()
        self.assertEqual(self.meta.coins, 400)
        self.assertEqual(self.client.get(reverse("api-get-locked-quests")).data, [])
        featured = self.client.get(reverse("api-get-featured-quests")).data
        self.assertEqual({quest["name"] for quest in featured}, {"Normal quest", "Paid quest"})
        purchased = next(quest for quest in featured if quest.get("is_unlocked"))
        self.assertEqual(purchased["id"], self.paid.pk)
        self.assertFalse(purchased["is_playlist"])
        self.assertFalse(purchased["is_user_quest"])

    def test_repeated_purchase_does_not_charge_again(self):
        self.purchase()
        response = self.purchase()

        self.assertEqual(response.status_code, 200)
        self.meta.refresh_from_db()
        self.assertEqual(self.meta.coins, 400)
        self.assertEqual(self.user.unlocked_quests.count(), 1)

    def test_failed_purchase_keeps_quest_in_shop(self):
        self.meta.coins = 0
        self.meta.save()
        response = self.purchase()

        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.user.unlocked_quests.count(), 0)
        self.assertEqual(
            [quest["id"] for quest in self.client.get(reverse("api-get-locked-quests")).data],
            [self.paid.pk])
        self.assertEqual(
            [quest["name"] for quest in self.client.get(reverse("api-get-featured-quests")).data],
            ["Normal quest"])

    def test_purchase_is_scoped_to_current_user(self):
        self.purchase()
        other = User.objects.create_user(
            username="other", email="other@example.com", password="testpass")
        self.client.force_authenticate(user=other)

        self.assertEqual(
            [quest["id"] for quest in self.client.get(reverse("api-get-locked-quests")).data],
            [self.paid.pk])
        self.assertEqual(
            [quest["name"] for quest in self.client.get(reverse("api-get-featured-quests")).data],
            ["Normal quest"])

    def test_hiding_normal_quest_keeps_purchase_with_same_id(self):
        self.purchase()
        self.client.post(reverse("api-hide-quest", args=[self.normal.pk]))

        featured = self.client.get(reverse("api-get-featured-quests")).data
        self.assertEqual([quest["name"] for quest in featured], ["Paid quest"])
        self.assertTrue(featured[0]["is_unlocked"])

    def test_purchased_quests_respect_featured_filters(self):
        self.purchase()
        response = self.client.get(
            reverse("api-get-featured-quests"), {"max_difficulty": 2})

        self.assertEqual([quest["name"] for quest in response.data], ["Normal quest"])
