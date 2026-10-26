from django.core.management.base import BaseCommand

from progress.reminders import send_streak_reminders

class Command(BaseCommand):
    help = 'Sends streak reminders to users whose streak ends unless they complete a quest today'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='List who would be reminded without sending anything',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        results = send_streak_reminders(dry_run=dry_run)

        sent = results['sent']
        verb = 'Would send' if dry_run else 'Sent'
        self.stdout.write(
            self.style.SUCCESS(f'{verb} streak reminders to {len(sent)} users')
        )
        if dry_run and sent:
            self.stdout.write(', '.join(user.username for user in sent))
        if results['already_reminded']:
            self.stdout.write(f'Skipped {len(results["already_reminded"])} users (already reminded today)')
        if results['no_tokens']:
            self.stdout.write(f'Skipped {len(results["no_tokens"])} users (no active push tokens)')
        if results['failed']:
            self.stdout.write(
                self.style.ERROR(f'Failed to send to {len(results["failed"])} users (will retry next run)')
            )
