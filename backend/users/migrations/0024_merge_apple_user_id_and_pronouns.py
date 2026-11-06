# Joins the two 0023 migrations: Apple sign-in (log-in branch) and pronouns (d3 branch).

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0023_user_apple_user_id'),
        ('users', '0023_usermeta_pronouns'),
    ]

    operations = [
    ]
