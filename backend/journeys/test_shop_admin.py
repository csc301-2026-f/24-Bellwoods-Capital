from django.contrib.auth.models import Permission
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from journeys.models import LockedQuest, QuestType
from users.models import User, UserMeta


class CoinQuestAdminTest(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="shopadmin", email="admin@example.com", password="testpass")
        self.shopper = User.objects.create_user(
            username="shopper", email="shopper@example.com", password="testpass")
        self.meta = UserMeta.objects.create(
            user=self.shopper, firstname="Test", lastname="Shopper",
            age=20, sex="O", coins=500)
        self.quest = LockedQuest.objects.create(
            name="Mindful walk", description="Notice your surroundings",
            instructions="Take a short walk", explanation="Practise mindfulness",
            type=QuestType.MINDFULNESS, unlock_price=100)
        self.quest.tags.add("outdoors")
        self.list_url = reverse("admin:journeys_lockedquest_changelist")
        self.add_url = reverse("admin:journeys_lockedquest_add")
        self.change_url = reverse(
            "admin:journeys_lockedquest_change", args=[self.quest.pk])
        self.client.force_login(self.admin)

    def quest_data(self, **changes):
        data = {
            "name": self.quest.name,
            "description": self.quest.description,
            "instructions": self.quest.instructions,
            "explanation": self.quest.explanation,
            "type": self.quest.type,
            "tags": "outdoors",
            "unlock_price": 100,
            "_save": "Save",
        }
        data.update(changes)
        return data

    def api_client(self):
        client = APIClient()
        client.force_authenticate(user=self.shopper)
        return client

    def test_admin_index_identifies_coin_purchasable_quests(self):
        response = self.client.get(reverse("admin:index"))

        self.assertContains(response, "Coin-purchasable quests")
        self.assertContains(response, self.list_url)

    def test_listing_can_search_tags_filter_type_and_sort_price(self):
        other = LockedQuest.objects.create(
            name="Creative writing", description="Write a story",
            type=QuestType.ADVENTURE, unlock_price=200)
        response = self.client.get(self.list_url, {"q": "outdoors"})
        self.assertEqual(list(response.context["cl"].queryset), [self.quest])

        response = self.client.get(self.list_url, {"type__exact": QuestType.ADVENTURE})
        self.assertEqual(list(response.context["cl"].queryset), [other])

        response = self.client.get(self.list_url, {"o": "-2"})
        self.assertEqual(list(response.context["cl"].queryset), [other, self.quest])
        self.assertContains(response, "Price (coins)")

    def test_create_quest_appears_in_shop(self):
        response = self.client.post(
            self.add_url, self.quest_data(name="New shop quest", unlock_price=250))

        self.assertRedirects(response, self.list_url)
        created = LockedQuest.objects.get(name="New shop quest")
        shop = self.api_client().get(reverse("api-get-locked-quests")).data
        entry = next(quest for quest in shop if quest["id"] == created.pk)
        self.assertEqual(entry["unlock_price"], 250)
        self.assertEqual(entry["tags"], ["outdoors"])

    def test_edit_preserves_ownership_and_updates_content(self):
        self.shopper.unlocked_quests.add(self.quest)
        response = self.client.post(
            self.change_url, self.quest_data(
                name="Updated walk", instructions="Walk for ten minutes", unlock_price=150))

        self.assertRedirects(response, self.list_url)
        self.quest.refresh_from_db()
        self.assertEqual(self.quest.name, "Updated walk")
        self.assertEqual(self.quest.instructions, "Walk for ten minutes")
        self.assertEqual(self.quest.unlock_price, 150)
        self.assertTrue(self.shopper.unlocked_quests.filter(pk=self.quest.pk).exists())
        self.meta.refresh_from_db()
        self.assertEqual(self.meta.coins, 500)
        client = self.api_client()
        self.assertEqual(client.get(reverse("api-get-locked-quests")).data, [])
        owned = client.get(reverse("api-get-featured-quests")).data
        self.assertEqual(owned[0]["name"], "Updated walk")
        self.assertEqual(owned[0]["instructions"], "Walk for ten minutes")

    def test_inline_price_change_is_used_for_next_purchase(self):
        response = self.client.get(self.list_url)
        formset = response.context["cl"].formset
        data = {
            "form-TOTAL_FORMS": formset.total_form_count(),
            "form-INITIAL_FORMS": formset.initial_form_count(),
            "form-MIN_NUM_FORMS": 0,
            "form-MAX_NUM_FORMS": 1000,
            "form-0-id": self.quest.pk,
            "form-0-unlock_price": 175,
            "_save": "Save",
        }
        response = self.client.post(self.list_url, data)
        self.assertRedirects(response, self.list_url)
        client = self.api_client()
        shop = client.get(reverse("api-get-locked-quests")).data
        self.assertEqual(shop[0]["unlock_price"], 175)

        response = client.post(reverse("api-unlock-quest"), {"quest": self.quest.pk})
        self.assertEqual(response.status_code, 200)
        self.meta.refresh_from_db()
        self.assertEqual(self.meta.coins, 325)

    def test_invalid_prices_are_rejected_without_saving(self):
        for price in (-1, "1.5", "not a number"):
            with self.subTest(price=price):
                response = self.client.post(
                    self.change_url, self.quest_data(unlock_price=price))
                self.assertEqual(response.status_code, 200)
                self.assertIn("unlock_price", response.context["adminform"].form.errors)
                self.quest.refresh_from_db()
                self.assertEqual(self.quest.unlock_price, 100)

    def test_zero_price_allows_free_unlock(self):
        response = self.client.post(self.change_url, self.quest_data(unlock_price=0))
        self.assertRedirects(response, self.list_url)

        response = self.api_client().post(
            reverse("api-unlock-quest"), {"quest": self.quest.pk})
        self.assertEqual(response.status_code, 200)
        self.meta.refresh_from_db()
        self.assertEqual(self.meta.coins, 500)
        self.assertTrue(self.shopper.unlocked_quests.filter(pk=self.quest.pk).exists())

    def test_delete_removes_quest_from_shop_after_confirmation(self):
        delete_url = reverse("admin:journeys_lockedquest_delete", args=[self.quest.pk])
        response = self.client.get(delete_url)
        self.assertContains(response, self.quest.name)
        self.assertTrue(LockedQuest.objects.filter(pk=self.quest.pk).exists())

        response = self.client.post(delete_url, {"post": "yes"})
        self.assertRedirects(response, self.list_url)
        self.assertFalse(LockedQuest.objects.filter(pk=self.quest.pk).exists())
        self.assertEqual(self.api_client().get(reverse("api-get-locked-quests")).data, [])

    def test_non_staff_users_are_redirected_to_admin_login(self):
        for user in (None, self.shopper):
            with self.subTest(user=user):
                self.client.logout()
                if user:
                    self.client.force_login(user)
                for url in (self.list_url, self.add_url, self.change_url):
                    response = self.client.get(url)
                    self.assertEqual(response.status_code, 302)
                    self.assertTrue(response.url.startswith(reverse("admin:login")))

    def test_staff_need_model_permissions(self):
        staff = User.objects.create_user(
            username="staff", email="staff@example.com",
            password="testpass", is_staff=True)
        self.client.force_login(staff)
        self.assertEqual(self.client.get(self.list_url).status_code, 403)

        staff.user_permissions.add(Permission.objects.get(
            content_type__app_label="journeys", codename="view_lockedquest"))
        self.assertEqual(self.client.get(self.list_url).status_code, 200)
        self.assertEqual(self.client.get(self.add_url).status_code, 403)
        response = self.client.post(self.change_url, self.quest_data(unlock_price=10))
        self.assertEqual(response.status_code, 403)
        delete_url = reverse("admin:journeys_lockedquest_delete", args=[self.quest.pk])
        self.assertEqual(self.client.post(delete_url, {"post": "yes"}).status_code, 403)
        self.quest.refresh_from_db()
        self.assertEqual(self.quest.unlock_price, 100)

        staff.user_permissions.add(Permission.objects.get(
            content_type__app_label="journeys", codename="change_lockedquest"))
        response = self.client.post(self.change_url, self.quest_data(unlock_price=75))
        self.assertRedirects(response, self.list_url)
        self.quest.refresh_from_db()
        self.assertEqual(self.quest.unlock_price, 75)
