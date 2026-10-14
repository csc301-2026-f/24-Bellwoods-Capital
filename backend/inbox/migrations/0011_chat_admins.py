from django.conf import settings
from django.db import migrations, models


def populate_admins(apps, schema_editor):
    Chat = apps.get_model("inbox", "Chat")
    for chat in Chat.objects.all():
        # If the chat already has explicit admins, leave as is
        if chat.admins.exists():
            continue
        # Promote all members to admin as a safe default for legacy data
        chat.admins.set(chat.members.all())


def unpopulate_admins(apps, schema_editor):
    Chat = apps.get_model("inbox", "Chat")
    for chat in Chat.objects.all():
        chat.admins.clear()


class Migration(migrations.Migration):

    dependencies = [
        ('inbox', '0010_auto_20250803_2235'),
    ]

    operations = [
        migrations.AddField(
            model_name='chat',
            name='admins',
            field=models.ManyToManyField(blank=True, related_name='admin_chats', to=settings.AUTH_USER_MODEL),
        ),
        migrations.RunPython(populate_admins, unpopulate_admins),
    ]
