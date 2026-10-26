# Merges the two 0021 migrations that landed on main in parallel
# (hidden quests and streak reminders), so `migrate` has a single leaf again.
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0021_user_hidden_quests'),
        ('users', '0021_usermeta_streak_reminders'),
    ]

    operations = []
