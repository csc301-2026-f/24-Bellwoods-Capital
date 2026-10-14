from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('inbox', '0011_chat_admins'),
    ]

    operations = [
        migrations.AddField(
            model_name='chat',
            name='profile_picture',
            field=models.ImageField(blank=True, null=True, upload_to='assets/chat_pics/'),
        ),
    ]
