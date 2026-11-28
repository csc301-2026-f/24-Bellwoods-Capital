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
| Hosting | Heroku (`thrive-testing`, `thrive-team24-dev`) |
| Mobile builds | Expo EAS, TestFlight (iOS) |
| Push notifications | Expo Notifications / Expo Push Service |
| Media storage | Cloudinary |
| Error monitoring | Rollbar |
| Testing | Jest (frontend), Django test framework (backend) |
| Version control & repo hosting | Git / GitHub |
| Project management | GitHub Boards |
| Communication | Discord (internal), Slack (partner), Zoom (meetings) |

## External Dependencies

- **Expo Push Notification Service:** delivers push notifications. The app uses `expo-notifications` and the backend uses `exponent-server-sdk`.
- **Heroku:** hosts the backend and its PostgreSQL database (see [Environments](#environments)). Heroku Scheduler runs `send_streak_reminders` every 10 minutes.
- **Cloudinary:** stores uploaded images and media (10 MB limit per image).
- **OpenAI API:** powers the in-app chatbot (`backend/chatbot`) and the AI picks quests.
- **Gmail SMTP:** sends the app's outgoing emails.
- **Sign in with Google / Apple:** third-party sign-in. The backend verifies Google and Apple identity tokens.
- **Main libraries:**
  - Frontend: React Navigation, React Native Paper, Axios, react-native-gifted-chat (messaging), react-native-webview (in-app videos), Moment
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
# Backend: all Django tests, from the repo root
docker compose run --rm thrive-app python manage.py test --noinput

# Frontend: Jest and lint
cd frontend
npm test
npx eslint .
```

### Environments

| Environment | Where | How it's deployed |
| --- | --- | --- |
| Dev | Heroku `thrive-team24-dev` | Deploys automatically from the `dev` branch |
| Release | Heroku `thrive-testing` | `heroku-deploy.yml` builds the backend Docker image and deploys it (off until repo secrets are set, see below) |
| Mobile | Expo EAS | `eas-build.yml` starts an Android APK and an iOS build after each merge to `main`. iOS builds use Xcode 26 and upload to TestFlight automatically |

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

> **Note:** near the end of the term the course's GitHub Actions usage cap was reached, so Actions was turned off for the repo. Until it's back on, run the frontend and backend test commands above locally before merging.

**Dependabot** (`.github/dependabot.yml`) opens grouped update PRs once a month for GitHub Actions, frontend npm packages and backend pip packages. It skips major version updates and Expo/React Native packages, since those need to be planned by hand.

These workflows are off until repo secrets are set up:

- `heroku-deploy.yml.disabled`: builds the backend Docker image and deploys it to Heroku (`thrive-testing`).
- `monthly-xp-reset.yml.disabled`: on the 1st of each month, runs `reset_monthly_xp` on Heroku to reset the leaderboard.

To re-enable one, remove `.disabled` from its name after adding the secrets it uses.

### Release notes for maintainers

- `react-native-webview` (used for in-app quest videos) is a native module, so shipping it needs a new store / TestFlight build, not an over-the-air update.
- The backend keeps the App Store build (1.4) working: the older buddy and privacy fields are still returned for it, and can be switched off once everyone has updated.

### Never commit

- `.env` files and `frontend/contexts/networkingHelpers/constants.js`
- Database dumps (`*.dump`, `*.sql`, `db.sqlite3`)
- The Android signing keystore (`frontend/happinessapp.jks`)
- APK builds (`*.apk`). Share APKs through the Drive folder instead.

The known files are gitignored, but check `git status` before committing.

## D4 Improvement Highlights

D4 focused on the partner's bug reports and nice-to-haves, plus security and release prep. Quests are simpler to complete, journeys and buddies are easier to find, profiles have more privacy options, and the app is ready for TestFlight.

### Quests

- **One quest page.** The answer box now sits on the quest page itself, with a single **Finish quest** button, instead of a separate response screen. Counted quests show the number to log and a running total, during the quest, on completion and in History.
- **Clearer quest page.** "How to do it" comes first and reads as one block of text instead of numbered steps. "Why do this quest?" is a dropdown underneath, and older quests fall back to their description.
- **In-app videos.** YouTube and Vimeo videos play inside the quest, with an "Open in YouTube/Vimeo" link underneath as a backup.
- **Post-quest check-in.** Users rate how they feel and how much they liked the quest on two 1–10 sliders, saved for every quest type. One **Submit** button finishes the check-in, and Share and Add to Favourites are available right there.
- **Quest creation.** You can create a quest or journey straight from Explore (a new **Created** tab, which replaced "For you"). The "Why do this quest?" and "Instructions" boxes are taller and scroll inside themselves, swiping down no longer closes the form and loses your text, "Something to count" is marked optional, and the "Quest created" pop-up says where the quest was saved and who can see it.
- **Reliability.** The creation success animation plays reliably, double taps can't submit a quest or a check-in twice, and double-tapping Hide no longer breaks Undo.
- **AI picks.** AI-generated quests are labelled "AI picks", with a tag on each quest and a banner explaining they're written by AI and refreshed every 24 hours.
- **Photos.** Quest photos and journey cover photos show on every screen, and built-in quests keep their category art.
- **Shop.** After finishing a bought quest, **Back to Today** takes you home. In Django Admin, "Locked quests" are now "Coin-purchasable quests", with search, filters and prices you can edit from the list. People who already bought a quest keep it after it's edited.

### Journeys

- **Full descriptions.** Journey pages show the whole description instead of cutting it off behind Read more.
- **Searchable journey filter.** Search journeys by name or tag, and optionally show only the ones you've selected.
- **"Want more today?"** suggests the next unfinished quest from your other active journeys, then falls back to personalized recommendations.
- **Repeated quests.** A quest that appears on more than one day of a journey no longer breaks the journey page.

### Buddies, sharing and notifications

- **Add buddies.** Ranked suggestions that say why each person is suggested, a Pending section, and a "Meet someone new" match sheet. Search by username, first or last name, page by page, and send, accept or decline requests from search results and profiles. The contacts feature, which read the whole address book, was removed.
- **Buddy requests** arrive within 20 seconds even without a push notification, with clear progress and error messages.
- **Quest sharing.** One sharing flow for invitations and completed quests, with a custom message, several chats at once, and an optional response. A snackbar says where a saved shared quest goes, and You has a new **Shared quests** row.
- **Notifications.** Tapping a buddy request, chat message or group chat notification opens the right screen. Logging out removes the device's push token, so notifications can't reach the wrong account.

### Profiles and privacy

- **Profile visibility.** A private profile can be visible to *Buddies only* or *Only you*. Only you also hides your level, stats and achievements from buddies.
- **Profile tabs.** Profiles have Achievements, Quests and Favourites tabs, and show public quests and favourited quests.
- **Your own leaderboard spot.** Tapping yourself on the leaderboard opens your profile as buddies see it, instead of the edit page.

### Sign-up

- Sign-up checks the email's format and whether it's taken on the first page. If a duplicate email is caught later, users are sent back to that page with the error.

### Accessibility

- Screen reader labels on the bottom tabs and navigation buttons. Journey cards announce where they go and how far along you are, and Library journey options have a screen reader action (they used to be long-press only).

### Security

- Only a quest's or journey's maker can edit it, and an edit can't approve it. Only staff can add, change or delete the app's built-in quests and journeys.
- Buddy request endpoints act as the signed-in user, so no one can send, accept or decline as someone else.
- The user list for buddy search needs a login and no longer returns phone numbers. User lists and both leaderboards leave out the stats of anyone whose profile is private to you.

### Release

- iOS builds use Xcode 26 and upload to TestFlight automatically.
- A dev environment (`thrive-team24-dev`) deploys automatically from the `dev` branch.

## Testing the App (for TAs)

Everything except Apple Sign-In can be tested directly through the APK.

### Running locally (backup if the APK doesn't work)

1. **Point the app at your local backend.** In `frontend/contexts/networkingHelpers/`, copy `constants.js.example` to `constants.js` and set `ipv4` to `"localhost"`. In `BackendURL.js` in the same folder, comment out the Heroku line and uncomment the local one, so it reads:

   ```js
   import constants from "./constants"
   // export default url = "https://thrive-testing.herokuapp.com";
   export default url = "http://" + constants.ipv4 + ":8000";
   ```

2. **Build and run the app.** From `frontend/`, run `npm install`, then `npx expo run:ios`. The first build takes several minutes. When it finishes, the app opens in the iOS Simulator.

### Core workflows

#### Quests

**Completing a quest**
1. On the **Today** tab, tap **Start quest** on today's quest card. If today's quest is already done, pick one under **Want more today?** instead.
2. Read "How to do it", and tap **Why do this quest?** to open or close it. If the quest has a video, it plays on the page.
3. Type a response under **How did it go?** (and the number, for counted quests), then tap **Finish quest**.
4. On "How did that feel?", optionally move the sliders, then tap **Submit**. Confetti plays on the "Nicely done." screen.

**Creating a quest**
1. Go to **Explore → Created** (or **You → Created by you**) and create a quest, filling in all the sections. Long text scrolls inside its box, and swiping down doesn't close the form.
2. The creation animation plays, and the pop-up says where the quest was saved and who can see it.

**AI picks:** on **Explore**, AI-generated quests show an "AI-generated" tag, and the AI picks banner explains they're refreshed every 24 hours.

**Hiding a quest with Undo**
1. On **Explore → Quests**, press and hold a quest and select **Hide this quest**. Bought (shop) quests can't be hidden.
2. Tap **Hide quest** to confirm. The quest disappears and a snackbar appears at the bottom.
3. Tap **Undo**. The quest returns to its exact spot, without reshuffling the list, even if you double-tapped Hide.
4. To bring a quest back later, tap **View N hidden quests** at the bottom of the Quests list (or **You → Hidden quests**), then tap **Restore**.

**Shop purchases**
1. Log in as `thrive_ta` / `testpass123`.
2. On **Explore**, tap the coins button to open **Unlock quests**, choose a quest and confirm the purchase.
3. Check that the quest leaves the shop and your coin balance decreases.
4. Find the quest in the Quests list, start it, and finish it. **Back to Today** takes you home.

#### Journeys

**Completing a journey**
1. On **Today**, tap **Start a journey**, choose a journey, and tap **Start this journey**. The full description shows on the journey page.
2. Tap **Continue with Day 1** and complete the quest (Finish quest → Submit). This shows only the normal quest animation.
3. Tap **Back to Today**, open the journey card, and tap **Continue with Day 2**. The next day is available right away, even though the screen says "tomorrow."
4. Repeat for each remaining day. Finishing the last one plays the balloons along with the confetti and badge on the "Nicely done." screen. A shorter journey gets you there faster.

**Finding a journey:** on **Explore**, open the filter, type part of a journey's name or a tag in the journey search, and optionally turn on "selected only".

#### Buddies and sharing

**Buddy request animation**
1. Sign in as `TestingFriendAnimation` / `)35idCO;y7k8`.
2. Go to the **Buddies** tab and tap the person-with-a-plus icon in the top right.
3. Tap **Buddy requests** and accept the request. The animation plays.

**Finding buddies:** on the same Add buddies screen, search by username or name, look through the suggestions and the **Meet someone new** sheet, and send a request from the results.

**Sharing a quest:** on the "How did that feel?" screen, tap the share icon, pick one or more chats, add a message, and send. The shared quest card appears in each chat.

**Leaderboard rank-up:** complete quests until you rank up on the leaderboard. ([Video](https://drive.google.com/file/d/1y3ORXFC-JVDLCnBxi3r4_rYOFexvIm00/view?usp=sharing)) Tapping yourself on the leaderboard opens your profile as buddies see it.

**Welcome back:** close and reopen the app. ([Video](https://drive.google.com/file/d/1qPtLAYQlkBiDZiMSW8iP9RBzdfDRC41e/view?usp=sharing))

#### Profiles and privacy

**Bio and pronouns**

Users can add a bio of up to 150 characters and up to 4 pronoun tags (10 characters each). Saving one doesn't clear the other.

1. Log in, open the **You** tab (bottom right), tap your name (**View profile**), then tap **Edit profile**.
2. Try the limits:
   - Bio stops accepting input at 150 characters. Clear all text and tap **Save** to delete the bio. Tap the back arrow (top left) to cancel changes.
   - Pronouns: up to 4 tags. Typing `he/him` shows an error asking you to add one pronoun at a time. Duplicates are ignored. Tap **x** on a tag to remove it.
3. To check they show to other users, switch to another test account, go to **Buddies**, tap the person-with-a-plus icon (top right), search for the original account and tap it. Bio and pronouns show even on a private profile.

**Profile tabs:** open any profile to see its Achievements, Quests and Favourites tabs.

**Private profiles**

When the profile is private, people who can't see it get just the name, username, pronouns, bio and a lock card. Level, stats, achievements and other locked info are never sent by the backend.

1. Log in, tap the gear icon (top right), and turn **Private profile** on. Under **Who can see your profile?**, choose **Buddies only**.
2. Switch to a second account that isn't buddies with the first. Go to **Buddies**, tap the person-with-a-plus icon (top right), search for the first account and tap it. You see only the name, username, pronouns, bio and a lock card. Send a buddy request from there (saves a login later).
3. The first account also won't be on this account's **Leaderboard**. People whose stats are private to you are left off both boards.
4. Accept the buddy request on the first account (**Buddies →** person-with-a-plus icon **→ Buddy requests**), then reopen its profile on the second account. The full profile now shows, and it now appears on the leaderboard.
5. Back on the first account, switch to **Only you**. The buddy now sees the lock card too, and the first account drops off their leaderboard.

#### Sign-in

**Email login, show password and Remember Me**
1. **Returning user:**
   - Log in with `testuser1` (username) or `testuser1@example.com` (email) and password `testpass123`.
   - Toggle **Show Password** to show or hide the password.
   - Tap the info icon beside **Remember Me** to see how it works.
   - Enable **Remember Me** to save the username or email from the last successful login. Log out and return to the login page to check that it's remembered.
2. **New user:**
   - Tap **Sign Up** at the bottom of the login page. Try an invalid or already-used email: the error shows on the first page.
   - Enter the required information and complete registration.
   - Tap **Sign In** at the bottom of the sign-up page to return to login, or choose Google or Apple to use an existing account.

**Google Sign-In**
1. **New user (creates an account):** tap **Continue with Google**. If no Google account is on the device yet, choose **Add another account** and sign in with your test Gmail; otherwise pick it from the list.
   *Expected:* you're signed into the app. A new account is created from your Google name and email, with no password needed.
2. **Returning user:** log out (**Settings → Log out**), tap **Continue with Google** again, and pick the same Gmail.
   *Expected:* you're signed back into the same Thrive account, not a duplicate.
3. **Cancelling:** log out, tap **Continue with Google**, then press **Back** to close the account picker.
   *Expected:* you stay on the login screen with no error popup or crash.

**Apple Sign-In**

Use the iOS Simulator development build (`npx expo run:ios`). The Apple button does not appear in Expo Go or on Android.

1. **New user (creates an account):** tap **Continue with Apple**. If the simulator isn't signed into an Apple Account yet, open Settings on the simulator, sign in with your Apple ID, then tap **Continue with Apple** again. On Apple's sheet, continue and share your name and email.
   *Expected:* you're signed into the app. A new Thrive account is created from your Apple name and email, with no password needed.
   *Note:* a JSON parse error may pop up after Home opens. It comes from the AI quests request when `OPENAI_API_KEY` is a dummy value. Sign-in succeeded if Home opened.
2. **Returning user:** log out (**Settings → Log out**), tap **Continue with Apple** again, and use the same Apple ID.
   *Expected:* you're signed back into the same Thrive account, not a duplicate.
3. **Cancelling:** log out, tap **Continue with Apple**, then tap **Cancel** on Apple's sheet.
   *Expected:* you stay on the login screen, with no error popup and no crash.

## Earlier Improvements

**D3:** New animations made the app more engaging: celebrations for completing quests and journeys, a leaderboard rank-up animation, a quest creation card, an add-friend heart, and a welcome back screen. Sign-in became smoother with Google and Apple sign-in, and email or username login. Profiles gained a bio, pronouns, and a private setting. Purchased quests move from the shop to the main quest list and can't be bought or charged twice. The app was rebuilt on a new design system with a four-tab layout (Today, Explore, Buddies, You), and GitHub Actions CI and automatic EAS builds were added.

**D2:** Quest filters (time, difficulty, recently completed, journeys and Others, combined with search), hiding quests with a Hidden Quests screen and Undo, push notification infrastructure, and streak reminders.

## Non-Functional Requirements

Our team has worked to improve Thrive's accessibility, security, reliability, and maintainability.

- **Accessibility:** added VoiceOver/TalkBack support to core quest components, including descriptive labels, accessibility roles, and control states (PR #84), and to navigation: bottom tabs, journey cards and Library journey options (PR #168). Implemented reduced-motion support for animations (PR #75), and raised muted-text contrast to at least 4.5:1 (PR #49).
- **Security:** implemented authenticated push-token APIs with input validation and user ownership checks (PR #12). Improved sign-in security by avoiding password persistence (PR #79). Added backend-enforced profile privacy, including *Only you* (PRs #97, #123). Locked down buddy requests to the signed-in user (PR #106), quest and journey edits to their maker and built-in content to staff (PRs #163, #167), and removed phone numbers and private users' stats from user lists and leaderboards (PRs #165, #169).
- **Reliability:** added notification error handling, timeouts, automatic retries, and invalid-token deactivation (PR #19). Prevented duplicate quest submissions, cleaned up push tokens on logout, and made buddy requests arrive without relying on push notifications.
- **Testing:** automated frontend and backend tests, linting, and dependency monitoring through GitHub Actions CI (PR #68), with tests added alongside each D4 fix.

**Future improvements:** expand accessibility testing for dynamic text sizing, migrate authentication tokens from AsyncStorage to secure storage, and improve validation across older API endpoints.
