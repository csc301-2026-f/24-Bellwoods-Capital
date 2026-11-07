from django.db import migrations


class Migration(migrations.Migration):
    """Joins the private-profile field (d3) with the Apple ID and pronouns merge (log-in)."""

    dependencies = [
        ('users', '0024_merge_apple_user_id_and_pronouns'),
        ('users', '0024_usermeta_is_private'),
    ]

    operations = []
