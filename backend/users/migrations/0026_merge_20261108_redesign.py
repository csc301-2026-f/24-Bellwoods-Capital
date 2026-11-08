# Joins main's 0025 merge (Apple ID + private profiles) with redesign's 0024 merge (Apple ID + pronouns).
# Keep 0024_merge_apple_user_id_and_pronouns: it is already applied on the shared Heroku database.

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0024_merge_apple_user_id_and_pronouns'),
        ('users', '0025_merge_20261108_1847'),
    ]

    operations = []
