from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('inbox', '0012_chat_profile_picture'),
    ]

    operations = [
        migrations.AddField(
            model_name='message',
            name='share_purpose',
            field=models.CharField(blank=True, default='', max_length=8),
        ),
        migrations.AddField(
            model_name='message',
            name='reflection',
            field=models.TextField(blank=True, default=''),
        ),
    ]
