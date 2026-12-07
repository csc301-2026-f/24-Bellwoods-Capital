
# Thrive Software Developer Guide

This guide is intended for developers who want to contribute to Thrive. If you are looking for instructions on using the app, see the user guide instead.


## How to Use This Guide

If you're new to the project, start with [Development Requirements](#development-requirements) and [Project Architecture](#project-architecture), then follow the backend and frontend setup instructions.

If you're already familiar with the project, use the sections below to find the information you need:

- **[Running the Backend](#running-the-backend) and [Frontend](#running-the-frontend):** Setting up and running the app locally.
- **[Developing the Backend](#developing-the-backend) and [Frontend](#developing-the-frontend):** Understanding where features are implemented and making changes.
- **[Testing Infrastructure](#testing-infrastructure):** Running tests before submitting changes.
- **[Deployment](#deployment):** Deploying the backend and building the mobile app.
- **[Environment Variables](#environment-variables):** Configuring credentials and external services.
- **[Firebase and Push Notifications](#firebase-and-push-notifications):** Setting up and testing push notifications.
- **[Troubleshooting](#troubleshooting):** Resolving common development issues.

This guide assumes basic programming knowledge and familiarity with Git and the command line.



## Development Requirements

Thrive uses React Native for the frontend, Python and Django for the backend, and PostgreSQL for the database. The backend runs in Docker and is hosted on Heroku. Expo is used for mobile development, while Expo Application Services (EAS) is used for building and distributing the app.

Before getting started, install:

- Docker Desktop
- Node.js 22 and npm
- Android Studio for Android development or Xcode for iOS development on macOS
- An Expo Go client compatible with Expo SDK 52 or a native development build

Python 3.9 and PostgreSQL 17 are provided by Docker. Installing Python locally is optional. The Heroku and EAS CLIs are only needed when working with their respective services.

## Project Architecture

| Location | Purpose |
| --- | --- |
| `frontend/App.js` | Initializes the app's theme and networking providers. |
| `frontend/navigation/` | Handles authentication, onboarding and navigation. |
| `frontend/screens/` | Contains application screens organized by feature. |
| `frontend/ui/` | Contains shared styles and UI controls. |
| `frontend/components/` | Contains reusable application components. |
| `frontend/contexts/Networking.js` | Manages shared state, authentication and backend requests. |
| `frontend/contexts/networkingHelpers/BackendURL.js` | Determines which backend the app connects to. |
| `backend/HappinessAppApi/` | Contains Django settings and the main API URL configuration. |

The frontend communicates with Django through REST API endpoints. Authenticated requests use token-based authentication. Application data is stored in PostgreSQL.

## Running the Backend

### Environment Setup

1. Start Docker Desktop.
2. In the `backend/` directory, copy `.env.example` and rename the copy to `.env`.
3. Fill in the required values using the [Environment Variables](#environment-variables) section of this guide.
4. Obtain any necessary development credentials from an authorized project maintainer.
5. Configure `DATABASE_URL` to use `postgres` as the database host for local development.

Optionally, create a Python virtual environment and run `pip install -r requirements.txt` from the backend directory.

Since the backend runs in Docker, installing Python dependencies locally is mainly useful for code editor support.

### Launch the Backend

From the backend directory, run:

```sh
docker compose up -d --build
```

To check that the containers are running:

```sh
docker compose ps
```

The following services should now be available:

- Django: http://localhost:8000
- pgAdmin: http://localhost:5050

The backend attempts to apply database migrations before starting. To check the backend logs, run:

```sh
docker compose logs --tail 100 thrive-app
```

The server may still start if migrations fail, so check for migration errors before continuing.

<details>
<summary><b>First-Time Database Setup (Optional)</b></summary>

To inspect the database, sign into pgAdmin using the local credentials defined in `backend/compose.yaml`.

Register a new server using the following settings:

- Host name/address: `postgres`
- Port: `5432`
- Database: As defined in `compose.yaml`
- Username: As defined in `compose.yaml`
- Password: As defined in `compose.yaml`

Once migrations have completed successfully, you can create a local administrator:

```sh
docker compose exec thrive-app python manage.py createsuperuser
```

To populate the database with sample users and content, run:

```sh
docker compose exec thrive-app python manage.py shell -c "exec(open('seed_test_data.py').read())"
```

The seed script creates test accounts, quests, a journey and sample quest history. Refer to the script for the test account login details.

Only run the seed script once per local database, as running it again may create duplicate history entries.

We recommend using the provided test data for local development. If you need to use an existing database backup, check with the project maintainer first. 

</details>

## Running the Frontend

1. Navigate to the `frontend/` directory and run `npm ci`.
2. To connect to your local backend, navigate to `contexts/networkingHelpers/` and copy `constants.js.example` to `constants.js`.
3. Set the IPv4 address according to the device you are using.

| Device | Address |
| --- | --- |
| iOS Simulator | `localhost` |
| Android Studio emulator | `10.0.2.2` |
| Physical device | Your computer's local network IPv4 address |

4. In `BackendURL.js`, enable the local backend URL and its constants import, and comment out the hosted backend URL. Keep these changes local.
5. Start your emulator and run `npx expo start --go` from the frontend directory.
6. Press `a` for Android or `i` for iOS.

When using a physical device, ensure it is connected to the same network as your computer.

Make sure your Expo Go client is compatible with the project's Expo SDK version.

<details>
<summary><b>Native Development Builds</b></summary>

Some features, such as Google and Apple sign-in and remote push notifications, require a native development build rather than Expo Go.

If `expo-dev-client` is not already installed, run:

```sh
npx expo install expo-dev-client
```

To create a local development build:

- Android: `npx expo run:android`
- iOS: `npx expo run:ios`

Alternatively, use the EAS development profile described in the [Deployment](#deployment) section.

Once the development build is installed, start the frontend using:

```sh
npx expo start --dev-client
```

Rebuild the app whenever native dependencies or native configuration change.

</details>

## Developing the Backend

This section assumes basic familiarity with Django.

The backend is divided into several Django apps, each responsible for different application features.

<details>
<summary><b>achievements</b></summary>

Responsible for modelling and updating user achievements, which are displayed in the app.

</details>

<details>
<summary><b>chatbot</b></summary>

Handles conversations with the Thrive Guide chatbot, including conversation history and AI-generated responses.

</details>

<details>
<summary><b>inbox</b></summary>

Handles direct messages, group chats, unread messages, group membership and quest sharing between users.

</details>

<details>
<summary><b>journeys</b></summary>

Responsible for quest and journey management, including built-in content, user-created content, AI-generated quests, favourites, hidden quests and unlockable quests.

</details>

<details>
<summary><b>progress</b></summary>

Tracks quest completion, journey progress, streaks and scheduled streak reminders.

Unlike the journeys app, which manages the content itself, progress tracks how users interact with and complete that content.

</details>

<details>
<summary><b>questdata</b></summary>

Handles quest feedback, completion history, ratings and recommendations.

</details>

<details>
<summary><b>survey</b></summary>

Manages surveys and their associated questions.

</details>

<details>
<summary><b>surveydata</b></summary>

Stores user survey responses and feedback.

</details>

<details>
<summary><b>users</b></summary>

Responsible for account creation, authentication, Google and Apple sign-in, profiles, privacy settings, buddy management, XP and coins.

</details>

<details>
<summary><b>notifications</b></summary>

Handles device push token registration, removal and notification delivery through Expo.

</details>

When modifying backend functionality, start with the relevant app's `urls.py`, then follow the associated views, serializers and models.

### Database Maintenance

The local PostgreSQL database persists across Docker restarts and branch changes. This means migration issues may occur when switching between branches.

After modifying a Django model, generate migrations using:

```sh
docker compose exec thrive-app python manage.py makemigrations
```

Apply migrations using:

```sh
docker compose exec thrive-app python manage.py migrate
```

To check migration status:

```sh
docker compose exec thrive-app python manage.py showmigrations
```

Review new migrations before committing them.

If the local database becomes incompatible with the current branch, consider using a fresh local database and reseeding it. Back up any local data you need before resetting the database.

### Scheduled Tasks

The backend includes management commands for monthly XP resets and streak reminders.

- `python manage.py reset_monthly_xp` archives monthly XP and resets eligible users' monthly totals.
- `python manage.py send_streak_reminders` processes scheduled streak reminders.

To test streak reminder eligibility without sending notifications:

```sh
docker compose exec thrive-app python manage.py send_streak_reminders --dry-run
```

The README documents a Heroku Scheduler job for streak reminders every 10 minutes. The monthly XP workflow is currently marked as disabled.

Confirm the active schedules with a maintainer before modifying or running scheduled tasks on the hosted backend.

## Developing the Frontend

The frontend uses React Native. Both class and functional components exist throughout the application. Please use functional components during future development and reuse the shared styles and controls in `frontend/ui/` where possible.

The application is organized into four main tabs: Today, Explore, Buddies and You.

### Authentication and Onboarding

The authentication and onboarding screens handle account creation, sign-in, email confirmation, password resets and first-time setup.

<details>
<summary><b>Authentication: Main Screens and Components</b></summary>

- `LoginStackNavigator.js`: Handles authentication navigation.
- `AuthScreens.js`: Contains authentication and account recovery screens.
- `SetupScreens.js`: Handles interest selection, streak reminder setup and other first-time setup steps.

The application also supports Google and Apple sign-in.

</details>

### Today

The Today screen displays a suggested quest, the user's streak and active journey progress. Additional quest suggestions may appear after the user completes a quest for the day.

<details>
<summary><b>Today: Main Screens and Components</b></summary>

- `TodayScreen.js`: Displays suggested quests, streaks and active journey progress.

</details>

### Explore

The Explore screen allows users to browse quests and journeys, search and filter content, manage created content and access AI-generated suggestions.

<details>
<summary><b>Explore: Main Screens and Components</b></summary>

- `ExploreScreen.js`: Contains the Quests, Journeys and Created sections.
- `JourneyDetailScreen.js`: Displays journey details and allows users to start, resume or leave journeys.
- `UnlockScreen.js`: Allows users to spend earned coins to unlock quests.
- `LibraryList`: Reusable component for displaying created content.

Users can also manage hidden quests and filter quests by journey, duration, difficulty and recent completion.

</details>

### Buddies

The Buddies screen provides messaging, buddy management and leaderboard functionality.

<details>
<summary><b>Buddies: Main Screens and Components</b></summary>

- `BuddiesScreen.js`: Contains Chats and Leaderboard.
- `ChatScreen.js`: Handles direct messages, group messages and shared quests.
- `GroupSettingsScreen.js`: Handles group and member management.
- `ProfileScreen.js`: Displays user profiles according to their visibility settings.

The Thrive Guide chatbot is accessible through Chats.

The leaderboard displays monthly XP and supports Everyone and Buddies views.

</details>

### You

The You screen provides access to the user's profile, settings, achievements, statistics, quest history, hidden quests and personal library.

<details>
<summary><b>You: Main Screens and Components</b></summary>

- `YouScreen.js`: Main navigation for personal features.
- `LibraryScreen.js`: Contains Favourites, Created and Shared content.
- `ProfileScreen.js`: Displays user profile information.
- `QuestFormScreen.js`: Creates and edits custom quests.
- `JourneyFormScreen.js`: Creates and edits custom journeys.
- `QuestPickerScreen.js`: Selects quests when creating or editing journeys.

</details>

### Quest Completion

Completing a quest generally takes the user through the following screens:

<details>
<summary><b>Quest Completion: Main Screens and Components</b></summary>

- `QuestDetailScreen.js`: Displays quest instructions, inputs, media and reminders.
- `CheckInScreen.js`: Collects user feedback during the standard completion flow.
- `QuestCompleteScreen.js`: Displays completion results and celebrations.
- `ShareQuestScreen.js`: Allows eligible quests to be shared through chats.

Purchased quests have a separate completion path through the completion screen.

Celebration components and animations are located in `components/celebrations/`, `components/animations/` and `hooks/`.

</details>

### General Information

- `contexts/Networking.js`: Manages shared state and communication with the backend.
- `navigation/MainStackNavigator.js`: Handles main application navigation.
- `utils/notificationRoute.js`: Determines which screen opens when a notification is tapped.

Some older navigation routes remain for compatibility. Check existing references before removing or renaming them.

## Testing Infrastructure

GitHub Actions workflows are configured for automated testing. However, GitHub Actions was reported to be disabled at the time of handover.

Until it is re-enabled, developers should run tests locally before opening pull requests.

The workflow in `.github/workflows/ci.yml` includes frontend tests, backend tests, Expo Doctor, migration checks and linting.

### Frontend Testing

From the frontend directory, run:

```sh
npm test -- --runInBand --watch=false
```

Frontend tests are located in `frontend/tests/` and use Jest, jest-expo and React Native Testing Library.

### Backend Testing

Ensure Docker is running and the environment variables point to the local database.

From the backend directory, run:

```sh
docker compose exec -T thrive-app python manage.py makemigrations --check --dry-run
docker compose exec -T thrive-app python manage.py migrate --noinput
docker compose exec -T thrive-app python manage.py test --noinput
```

Django creates a separate database for testing. The local PostgreSQL account must have permission to create databases.

Standard automated tests do not require production data or production API credentials.

## Deployment

### Backend Deployment (Heroku)

The backend is hosted on Heroku using Docker.

Before deploying:

- Run the relevant tests.
- Review database migrations.
- Coordinate with other teams using the shared backend.
- Record the current Heroku release in case a rollback is needed.
- Ensure local environment files, database backups and private credentials are excluded from the Docker build.

The Heroku deployment workflow is currently reported to be disabled. An authorized maintainer can deploy manually using Heroku Container Registry.

From the repository root, with the Heroku CLI installed, run:

```sh
heroku login
heroku container:login
docker build --platform linux/amd64 -t registry.heroku.com/<app-name>/web ./backend
docker push registry.heroku.com/<app-name>/web
heroku container:release web --app <app-name>
heroku logs --tail --app <app-name>
```

Replace `<app-name>` with the approved Heroku application name.

After deployment, check the startup logs and test affected features using authorized test accounts.

Note that rolling back a Heroku release does not automatically reverse database migrations.

### Frontend Deployment (EAS)

From the frontend directory, run `npm ci`.

Install the EAS CLI:

```sh
npm install -g eas-cli
```

Sign into an authorized Expo account:

```sh
eas login
```

The available build profiles are defined in `frontend/eas.json`.

| Build Type | Command |
| --- | --- |
| Android development | `eas build -p android --profile development` |
| iOS development | `eas build -p ios --profile development` |
| Android preview APK | `eas build -p android --profile preview` |
| iOS ad hoc preview | `eas build -p ios --profile preview4` |
| Android release | `eas build -p android --profile production` |
| iOS TestFlight | `eas build -p ios --profile production --auto-submit` |

For iOS ad hoc testing, register devices using `eas device:create` when necessary.

Before creating release builds, confirm the backend URL in `BackendURL.js`. EAS build profiles do not automatically switch the backend.

Confirm the intended release environment and signing credentials with the project maintainer.

### TestFlight

After submitting an iOS build:

1. Open App Store Connect.
2. Select the Thrive application.
3. Navigate to TestFlight.
4. Confirm that the intended build has finished processing.
5. Complete any required compliance information.
6. Add the build to the appropriate tester group.

External testing may require Apple's TestFlight App Review.

To submit an existing build, run:

```sh
eas submit -p ios --profile production
```

## Environment Variables

Local backend environment variables should be stored in `backend/.env`. Hosted environment variables are managed through Heroku Config Vars.

Use local development credentials where possible and obtain external service credentials from an authorized maintainer.

**Never commit actual credentials or private service-account keys.**

| Variable | Purpose |
| --- | --- |
| `DJANGO_SECRET_KEY` | Django security and signing. Generate a random value for local use. |
| `DEBUG_DJANGO` | Enables debug mode. Use `TRUE` locally and `FALSE` for hosted releases. |
| `DATABASE_URL` | PostgreSQL connection URL. |
| `DATABASE_PASSWORD` | Password for the fallback database connection. |
| `OPENAI_API_KEY` | Thrive Guide and AI-generated quests. A non-empty dummy value can be used for startup and standard tests. |
| `CLOUDINARY_API_KEY` | Media upload authentication. |
| `CLOUDINARY_API_SECRET` | Media upload authentication. |
| `EMAIL_HOST_PASSWORD` | Email verification and password reset emails. Settings convert hyphens to spaces. |
| `GOOGLE_WEB_CLIENT_ID` | Google sign-in authentication. Must match the frontend configuration. |
| `ALLOW_SIGNED_OUT_BUDDY_CALLS` | Compatibility setting for older app versions. Consult a maintainer before changing. |
| `PORT` | Backend listening port. Heroku provides this automatically. |
| `EXPO_TOKEN` | Authentication for automated EAS builds. |
| `HEROKU_API_KEY` | Authentication for automated Heroku deployments. |
| `HEROKU_APP_NAME` | Identifies the Heroku deployment target. |

For local development with Docker Compose, use the following database URL format:

```text
postgresql://<user>:<password>@postgres:5432/<database>
```

Replace the placeholders with the local values defined in `compose.yaml`. Special characters in credentials must be URL-encoded.

Google and Apple sign-in require matching configuration in the frontend's `app.json` and the backend.

## Firebase and Push Notifications

Android remote push notifications use Firebase Cloud Messaging (FCM). iOS notifications use Apple Push Notification service (APNs).

The frontend registers Expo push tokens with Django. Django then sends notifications through the Expo Push Service, which delivers them to the user's device.

### Firebase Setup

1. Obtain authorized access to the existing Firebase and Expo projects.
2. Confirm that the Firebase Android application matches the package configured in `frontend/app.json`.
3. Verify that `frontend/google-services.json` contains the correct Android client configuration.
4. Confirm that FCM v1 is enabled.
5. Have an authorized administrator configure the Firebase service-account key in EAS Credentials.
6. Verify the EAS project ID and iOS APNs credentials.
7. Rebuild the application if native configuration changes.

**Never commit private Firebase service-account keys to the repository or include them in the mobile application.**

### Testing Push Notifications

Use a physical device with a native build installed.

1. Enable notification permissions.
2. Sign into an approved test account.
3. Send a message from a second test account.
4. Confirm that the notification is received.
5. Tap the notification and verify that it opens the correct conversation.

## Troubleshooting

| Issue | What to Check |
| --- | --- |
| Docker or Django fails to start | Check Docker Desktop, port conflicts, container logs and required environment variables. |
| Database or migration errors | Verify database credentials, migration status and whether PostgreSQL is running. |
| Frontend cannot connect to the backend | Check the backend URL, device IP address, firewall and network connection. Sign in again after switching databases. |
| Expo SDK mismatch | Ensure the Expo client is compatible with the project's SDK version. |
| Frontend changes are not appearing | Restart Expo using `npx expo start --clear`. |
| Sign-in or verification fails | Check email credentials, authentication configuration and native build requirements. |
| AI or media uploads fail | Check authorized OpenAI or Cloudinary credentials. |
| Notifications are not received | Check device permissions, push token registration, Expo delivery receipts and EAS credentials. |
| TestFlight build is missing | Check EAS submission status, App Store Connect processing and tester group assignment. |

Contact an authorized project maintainer for access to hosted services or changes to deployment and credential configuration.



