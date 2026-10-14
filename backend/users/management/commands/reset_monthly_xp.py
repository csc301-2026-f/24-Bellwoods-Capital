from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from users.models import UserMeta

class Command(BaseCommand):
    help = 'Resets monthly XP for all users'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Force reset even if last reset was within 24 days',
        )

    def handle(self, *args, **options):
        users = UserMeta.objects.all()
        reset_count = 0
        skipped_count = 0
        force = options['force']
        
        for user in users:
            # Check if last reset was more than 24 days ago (or never reset), or if force flag is used
            if force or user.last_reset is None or (timezone.now() - user.last_reset) > timedelta(days=24):
                user.last_month_xp = user.monthly_xp
                user.monthly_xp = 0
                user.last_reset = timezone.now()
                user.save()
                reset_count += 1
            else:
                skipped_count += 1
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully reset XP for {reset_count} users')
        )
        if skipped_count > 0:
            self.stdout.write(
                self.style.WARNING(f'Skipped {skipped_count} users (reset too recently)')
            )