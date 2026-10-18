# Thrive: Happy Habits — 24 Bellwoods Capital

## Project Overview
- A mobile app that gives users one short daily “quest” or multiple “quests” through journeys. It connects these positive psychology exercises to personal goals and includes a peer accountability system to help users build happier, healthier habits and keep coming back.

## Getting started

### Repo layout
- `frontend/`: React Native / Expo mobile app
- `backend/`: Django REST Framework API (runs in Docker with Postgres)
- `shell scripts/`: helper scripts for running and building the Expo app
- `deliverables/`: our course deliverables
- [DEVELOPER.md](./DEVELOPER.md): full developer setup guide
- [USER-GUIDE.md](./USER-GUIDE.md): app user guide

### Team docs (Google Drive)
Access is controlled by Drive sharing. If you can't open these, ask a team member.
- [Drive folder](https://drive.google.com/drive/folders/1PGxpMGBIdsBPDeJxUN8oJoN63Q9o3ODF)
- [Handoff Document](https://docs.google.com/document/d/1lT2ltz6bKmvuUDvDUWxMr40xEYj21olqnR7dcjOPEJ4/edit)
- [Links & Credentials](https://docs.google.com/document/d/1067uTB1VKF4kggFZ41SCGV85IhKcTEqSpCmqzpNlDC4/edit)

**All credentials and `.env` values come from the Links & Credentials doc. Never commit them to this repo.**

### Frontend quick start
```bash
cd frontend
npm install
cp contexts/networkingHelpers/constants.js.example contexts/networkingHelpers/constants.js
# edit constants.js and set ipv4 to your machine's IPv4 address
npm start   # then press a (Android) or i (iOS) with an emulator running
```
- By default the app talks to the deployed Heroku backend. To use your local backend, in `frontend/contexts/networkingHelpers/BackendURL.js` uncomment the `constants` import and the local URL, and comment out the deployed URL.
- Emulator setup and the optional Node 20.8.1 via NVM: see [DEVELOPER.md › Running the Frontend](./DEVELOPER.md#running-the-frontend).

### Backend quick start
Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).
```bash
cd backend
cp .env.example .env
# fill in .env with values from the Links & Credentials doc
docker compose up -d
```
- This starts Postgres, pgAdmin (http://localhost:5050) and Django (http://localhost:8000). Migrations run automatically on startup.
- Set `DEBUG_DJANGO=TRUE` in `.env` for local development. Otherwise Django only accepts `*.herokuapp.com` hosts.
- Loading real data into the local database, `.env` notes, and troubleshooting: see [DEVELOPER.md › Running the Backend](./DEVELOPER.md#running-the-backend) and [Database Maintenance](./DEVELOPER.md#database-maintenance).

### Push token API

Both endpoints require `Authorization: Token <user-token>` and a JSON body:

- `POST /api/push-tokens/register/`: send `{"expo_token": "ExponentPushToken[...]"}` with optional `"platform": "ios"` or `"android"`. Returns 201 for a new token or 200 for an existing token. Registration assigns the token to the current user and activates it. Omitting platform preserves its stored value.
- `POST /api/push-tokens/unregister/`: send `{"expo_token": "ExponentPushToken[...]"}`. Returns 204 and marks the current user's token inactive. Repeated requests and tokens belonging to other users also return 204 without changing other users' tokens. Use POST to avoid relying on a DELETE request body.

### Streak reminders

Users whose streak ends unless they complete a quest today get a push notification after their preferred alert time (default 9:00), in their own timezone. Each user gets at most one per day.

Settings endpoints (require `Authorization: Token <user-token>`):

- `GET /api/auth/get_streak_reminder_settings/`: returns `{"enabled", "timezone", "time"}`.
- `POST /api/auth/set_streak_reminder_settings/`: send any of `"enabled"` (true/false), `"timezone"` (IANA name, e.g. `"America/Toronto"`) and `"time"` (`"HH:MM:SS"`). The app should send the device's timezone, otherwise users stay on `America/Toronto`.

Reminders are sent by a management command, which needs to run on a schedule:

```bash
# from backend/, with the containers running
docker compose exec thrive-app python manage.py send_streak_reminders --dry-run   # list who would be reminded
docker compose exec thrive-app python manage.py send_streak_reminders             # send
```

On Heroku, it runs every 10 minutes with the [Heroku Scheduler](https://devcenter.heroku.com/articles/scheduler) add-on (one-time setup by whoever manages the Heroku app):

1. `heroku addons:create scheduler:standard -a thrive-testing`
2. `heroku addons:open scheduler -a thrive-testing`, then add a job that runs `python manage.py send_streak_reminders` every 10 minutes.

Running it more often than needed is safe: a user already reminded today is skipped.

### Running tests locally
```bash
# backend: from backend/, with the containers running (same tests CI runs)
docker compose exec thrive-app python manage.py test users --verbosity=2

# frontend: Jest
cd frontend
npm test
```

### CI
GitHub Actions workflows are currently off until repo secrets are set up:
- `heroku-deploy.yml.disabled`: builds the backend Docker image and deploys it to Heroku (`thrive-testing`).
- `monthly-xp-reset.yml.disabled`: on the 1st of each month, runs `reset_monthly_xp` on Heroku to reset the leaderboard.
- `test-backend.yml.disabled`: runs the Django `users` tests against Postgres on pushes to `main`/`develop`/`tests-fixes` and PRs to `main`/`develop`.
- `frontend-tests.yml`: Jest tests; the whole file is commented out.

To re-enable a workflow, remove `.disabled` from its name, and uncomment `frontend-tests.yml`, after adding the secrets it uses.

### Never commit
- `.env` files and `frontend/contexts/networkingHelpers/constants.js`
- Database dumps (`*.dump`, `*.sql`, `db.sqlite3`)
- The Android signing keystore (`frontend/happinessapp.jks`)
- APK builds (`*.apk`). Share APKs through the Drive folder instead.

The known files are gitignored, but check `git status` before committing.

## Task Management
- Tasks will be managed on Jira, which has different stages like "to-do", "in progress", "in review", and "done"

## Tech Stack
- Frontend: React Native
- Backend: Django
- Any other tools/services (hosting, database, etc.)

## External Dependencies
- Third-party libraries, APIs, or services the app relies on

## Team
- _Stakeholders.txt_ & _Planning.md_ are in the D1 folder

