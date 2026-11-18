# Thrive: Happy Habits — Team 24 (Bellwoods Capital)

## Project Overview

Thrive is a mobile app that gives users one short daily "quest", or several quests through multi-day journeys. It connects these positive psychology exercises to personal goals and includes a peer accountability system to help users build happier, healthier habits and keep coming back.

**Partner:** Bellwoods Strategic Capital

## Tech Stack

| Area | Tools |
| --- | --- |
| Frontend | React Native / Expo |
| Backend | Django REST Framework |
| Database | PostgreSQL |
| Containerization | Docker Compose |
| Hosting | Heroku (`thrive-testing`) |
| Mobile builds | Expo EAS |
| Push notifications | Expo Notifications / Expo Push Service |
| Media storage | Cloudinary |
| Error monitoring | Rollbar |
| Testing | Jest (frontend), Django test framework (backend) |
| Version control & repo hosting | Git / GitHub |
| Project management | GitHub Boards |
| Communication | Discord (internal), Slack (partner), Zoom (meetings) |

## External Dependencies

- **Expo Push Notification Service:** delivers push notifications. The app uses `expo-notifications` and the backend uses `exponent-server-sdk`.
- **Heroku:** hosts the backend (`thrive-testing`) and its PostgreSQL database. Heroku Scheduler runs `send_streak_reminders` every 10 minutes.
- **Cloudinary:** stores uploaded images and media.
- **OpenAI API:** powers the in-app chatbot (`backend/chatbot`).
- **Gmail SMTP:** sends the app's outgoing emails.
- **Main libraries:**
  - Frontend: React Navigation, React Native Paper, Axios, react-native-gifted-chat (messaging), Moment
  - Backend: Django, Django REST Framework, Gunicorn, WhiteNoise, psycopg2
- **Testing:** Jest with jest-expo and React Native Testing Library on the frontend; Django's test runner on the backend.

## For Developers

### Repo layout

| Path | Contents |
| --- | --- |
| `frontend/` | React Native / Expo mobile app |
| `backend/` | Django REST Framework API (runs in Docker with Postgres) |
| `shell scripts/` | Helper scripts for running and building the Expo app |
| `deliverables/` | Course deliverables |
| `DEVELOPER.md` | Full developer setup guide |
| `USER-GUIDE.md` | App user guide |

### Team docs (Google Drive)

- Drive folder
- Handoff Document
- Links & Credentials

Access is controlled by Drive sharing. If you can't open these, ask a team member. All credentials and `.env` values come from the Links & Credentials doc. **Never commit them to this repo.**

### Frontend quick start

```bash
cd frontend
npm install
cp contexts/networkingHelpers/constants.js.example contexts/networkingHelpers/constants.js
# edit constants.js and set ipv4 to your machine's IPv4 address
npm start   # then press a (Android) or i (iOS) with an emulator running
```

By default the app talks to the deployed Heroku backend. To use your local backend, open `frontend/contexts/networkingHelpers/BackendURL.js`, uncomment the `constants` import and the local URL, and comment out the deployed URL.

For emulator setup and the optional Node 20.8.1 via NVM, see `DEVELOPER.md` › Running the Frontend.

### Backend quick start

Requires Docker Desktop.

```bash
cd backend
cp .env.example .env
# fill in .env with values from the Links & Credentials doc
docker compose up -d
```

This starts Postgres, pgAdmin (http://localhost:5050) and Django (http://localhost:8000). Migrations run automatically on startup.

Set `DEBUG_DJANGO=TRUE` in `.env` for local development. Otherwise Django only accepts `*.herokuapp.com` hosts.

For loading real data into the local database, `.env` notes, and troubleshooting, see `DEVELOPER.md` › Running the Backend and Database Maintenance.

### Running tests locally

```bash
# Backend: from backend/, with the containers running (same tests CI runs)
docker compose exec thrive-app python manage.py test users --verbosity=2

# Frontend: Jest
cd frontend
npm test
```

### CI

GitHub Actions runs `.github/workflows/ci.yml` on every pull request and every push to `main`. Frontend or backend jobs are skipped when a change doesn't touch that part of the repo, and skipped jobs count as passing.

| Job | What it does |
| --- | --- |
| Detect changes | Checks which part of the repo (frontend or backend) the change touches, so the other jobs know whether to run |
| Frontend tests | Runs the Jest tests (`npx jest --ci`) on Node 22 |
| Expo doctor | Checks the Expo config and that dependency versions match the Expo SDK |
| Frontend lint (changed files) | On PRs, runs ESLint on the `.js`/`.jsx` files the PR changes. Errors fail the check |
| Backend (Docker build + tests) | Builds the same Docker image Heroku runs, then against a Postgres database checks for missing migrations, applies migrations, and runs all Django tests |
| Backend lint (changed files) | On PRs, runs `pylint -E` on the Python files the PR changes |

Branch protection on `main` requires all six checks to pass before a PR can be merged. Each job has a time limit, so a stuck run fails quickly instead of using up Actions minutes.

**Dependabot** (`.github/dependabot.yml`) opens grouped update PRs once a month for GitHub Actions, frontend npm packages and backend pip packages. It skips major version updates and Expo/React Native packages, since those need to be planned by hand.

These workflows are off until repo secrets are set up:

- `heroku-deploy.yml.disabled`: builds the backend Docker image and deploys it to Heroku (`thrive-testing`).
- `monthly-xp-reset.yml.disabled`: on the 1st of each month, runs `reset_monthly_xp` on Heroku to reset the leaderboard.

To re-enable one, remove `.disabled` from its name after adding the secrets it uses.

### Never commit

- `.env` files and `frontend/contexts/networkingHelpers/constants.js`
- Database dumps (`*.dump`, `*.sql`, `db.sqlite3`)
- The Android signing keystore (`frontend/happinessapp.jks`)
- APK builds (`*.apk`). Share APKs through the Drive folder instead.

The known files are gitignored, but check `git status` before committing.

## Testing the App (for TAs)

Everyone's features except Hayato's (Apple Sign-In) can be tested directly through the APK.

### Running locally (backup if the APK doesn't work)

1. **Point the app at your local backend.** In `frontend/contexts/networkingHelpers/`, copy `constants.js.example` to `constants.js` and set `ipv4` to `"localhost"`. In `BackendURL.js` in the same folder, comment out the Heroku line and uncomment the local one, so it reads:

   ```js
   import constants from "./constants"
   // export default url = "https://thrive-testing.herokuapp.com";
   export default url = "http://" + constants.ipv4 + ":8000";
   ```

2. **Build and run the app.** From `frontend/`, run `npm install`, then `npx expo run:ios`. The first build takes several minutes. When it finishes, the app opens in the iOS Simulator.

### Core workflows

#### Animations

**Quest creation (Marcus)**
1. Go to the **You** tab on the bottom bar and tap **Created by you**.
2. Create a quest, filling in all the sections.
3. The animation plays when the quest is created.

**Buddy request (Marcus)**
1. Sign in as `TestingFriendAnimation` / `)35idCO;y7k8`.
2. Go to the **Buddies** tab and tap the person-with-a-plus icon in the top right.
3. Tap **Buddy requests** and accept the request. The animation plays.

**Welcome back (Ivan):** close and reopen the app. ([Video](https://drive.google.com/file/d/1qPtLAYQlkBiDZiMSW8iP9RBzdfDRC41e/view?usp=sharing))

**Leaderboard rank-up (Ivan):** complete quests until you rank up on the leaderboard. ([Video](https://drive.google.com/file/d/1y3ORXFC-JVDLCnBxi3r4_rYOFexvIm00/view?usp=sharing))

**Quest completion (Tan)**
1. On the **Today** tab, tap **Start quest** on today's quest card. If today's quest is already done, pick one under **Want more today?** instead.
2. Tap **Begin quest**, type any response, and tap **Finish quest**.
3. On "How did that feel?", optionally pick a rating, then tap **Save and finish**.

**Journey completion (Tan)**
1. On **Today**, tap **Start a journey**, choose a journey, and tap **Start this journey**.
2. Tap **Continue with Day 1** and complete the quest (Begin quest → response → Finish quest → Save and finish). This shows only the normal quest animation.
3. Tap **Back to Today**, open the journey card, and tap **Continue with Day 2**. The next day is available right away, even though the screen says "tomorrow."
4. Repeat for each remaining day. Finishing the last one plays the balloons along with the confetti and badge on the "Nicely done." screen. A shorter journey gets you there faster.

#### Undo, profile customization and shop

**Better undo (Ryan)**

Lets users undo hiding a quest for about 4 seconds after hiding it. In D2, undo refreshed the entire quest page. In D3, the quest returns to the exact spot it was in, without reshuffling the list.

1. Log in and open the **Explore** tab. You'll be in the Quests section at the top by default.
2. Press and hold a quest and select **Hide this quest**. Bought (shop) quests can't be hidden.
3. Tap **Hide quest** to confirm. The quest disappears and a snackbar appears at the bottom.
4. Tap **Undo** and check that the quest returns to where it was.

*Known bug (fix planned for D4):* double-tapping **Hide quest** rapidly can hide the quest twice and make Undo put it at the end of the list. A single tap works correctly.

**Profile bio and pronouns (Ryan)**

Users can add a bio of up to 150 characters and up to 4 pronoun tags (10 characters each). Saving one no longer clears the other.

1. Log in, open the **You** tab (bottom right), and tap **Edit profile** under your name.
2. Try the limits:
   - Bio stops accepting input at 150 characters. Clear all text and tap **Save** to delete the bio. Tap the back arrow (top left) to cancel changes.
   - Pronouns: up to 4 tags. Typing `he/him` shows an error asking you to add one pronoun at a time. Duplicates are ignored. Tap **x** on a tag to remove it.
3. To check they show to other users, switch to another test account, go to **Buddies → Leaderboard → Everyone**, and find the original account.

**Private profiles (Ryan)**

A privacy toggle in Settings. When on, only buddies see the full profile; everyone else sees just the name, username, pronouns, bio and a lock card. Level, stats, achievements and other locked info are never sent by the backend.

1. Log in, tap the gear icon (top right), and turn **Private profile** on.
2. Switch to a second account that isn't buddies with the first, and send the first account a buddy request (saves a login later).
3. On the second account, go to **Buddies → Leaderboard → Everyone** and open the first account's profile. Stats and achievements are hidden.
4. Accept the buddy request from the first account, then reopen the profile. The full profile now shows.
5. Optionally, unfriend and check again.

**Shop purchases (Fred)**
1. Log in as `thrive_ta` / `testpass123`.
2. Open the shop, tap **Unlock with Coins** on a quest, and confirm the purchase.
3. Check that the quest disappears from the shop and your coin balance decreases.
4. Go to the Quests page, find the purchased quest, tap **Start Quest**, and confirm its details open.

#### Log-in

**Google Sign-In (Saithan)**
1. **New user (creates an account):** tap **Continue with Google**. If no Google account is on the device yet, choose **Add another account** and sign in with your test Gmail; otherwise pick it from the list.
   *Expected:* you're signed into the app. A new account is created from your Google name and email, with no password needed.
2. **Returning user:** log out (**Settings → Log out**), tap **Continue with Google** again, and pick the same Gmail.
   *Expected:* you're signed back into the same Thrive account, not a duplicate.
3. **Cancelling:** log out, tap **Continue with Google**, then press **Back** to close the account picker.
   *Expected:* you stay on the login screen with no error popup or crash.

**Email login, show password and Remember Me (William)**
1. **Returning user:**
   - Log in with `testuser1` (username) or `testuser1@example.com` (email) and password `testpass123`.
   - Toggle **Show Password** to show or hide the password.
   - Tap the info icon beside **Remember Me** to see how it works.
   - Enable **Remember Me** to save the username or email from the last successful login. Log out from the profile icon (top left) and return to the login page to check that it's remembered.
2. **New user:**
   - Tap **Sign Up** at the bottom of the login page, enter the required information, and complete registration.
   - Tap **Sign In** at the bottom of the sign-up page to return to login, or choose Google or Apple to use an existing account.

**Apple Sign-In (Hayato)**

Use the iOS Simulator development build (`npx expo run:ios`). The Apple button does not appear in Expo Go or on Android.

1. **New user (creates an account):** tap **Continue with Apple**. If the simulator isn't signed into an Apple Account yet, open Settings on the simulator, sign in with your Apple ID, then tap **Continue with Apple** again. On Apple's sheet, continue and share your name and email.
   *Expected:* you're signed into the app. A new Thrive account is created from your Apple name and email, with no password needed.
   *Note:* a JSON parse error may pop up after Home opens. It comes from the AI quests request when `OPENAI_API_KEY` is a dummy value. Sign-in succeeded if Home opened.
2. **Returning user:** log out (**Settings → Log out**), tap **Continue with Apple** again, and use the same Apple ID.
   *Expected:* you're signed back into the same Thrive account, not a duplicate.
3. **Cancelling:** log out, tap **Continue with Apple**, then tap **Cancel** on Apple's sheet.
   *Expected:* you stay on the login screen, with no error popup and no crash.

## D3 Improvement Highlights

New animations make the app more engaging: celebrations for completing quests and journeys, a leaderboard rank-up animation, a quest creation card, an add-friend heart, and a welcome back screen. Sign-in is smoother with third-party Google and Apple sign-in. Profiles can now be customized with a personal bio, pronouns, and a public/private setting. Purchased quests now move automatically from the shop to the user's main quest list, stay there after refreshing, and can't be bought or charged twice.

## Non-Functional Requirements

Our team has worked to improve Thrive's accessibility, security, reliability, and maintainability.

- **Accessibility:** added VoiceOver/TalkBack support to core quest components, including descriptive labels, accessibility roles, and control states (PR #84). Implemented reduced-motion support for animations (PR #75).
- **Security:** implemented authenticated push-token APIs with input validation and user ownership checks (PR #12). Improved sign-in security by avoiding password persistence (PR #79), and added backend-enforced profile privacy controls in our D3 feature branch (PR #97).
- **Reliability:** added notification error handling, timeouts, automatic retries, and invalid-token deactivation (PR #19).
- **Testing:** introduced automated frontend/backend testing, linting, and dependency monitoring through GitHub Actions CI (PR #68).

**Future improvements:** expand accessibility testing for dynamic text sizing, migrate authentication tokens from AsyncStorage to secure storage, and improve validation across older API endpoints.
