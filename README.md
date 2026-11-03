# Thrive: Happy Habits — Team 24 (Bellwoods Capital)
 
## Project Overview
 
A mobile app that gives users one short daily “quest” or multiple “quests” through journeys. It connects these positive psychology exercises to personal goals and includes a peer accountability system to help users build happier, healthier habits and keep coming back.
 
**Partner:** Bellwoods Strategic Capital
 
**Our work this term:** Our team worked mainly on implementing end-to-end features, bug fixing, and deploying to the Google Play Store. Currently, at the D2 milestone, we’ve fixed several bugs across the app, and implemented 3 features: a functioning notification system, the ability to hide and restore quests, and major improvements to the filtering.
 
**Codebase:** [https\://github.com/csc301-2026-f/24-Bellwoods-Capital](https://github.com/csc301-2026-f/24-Bellwoods-Capital). This README covers only the work done by Team 24\.
 
---
 
## How to Use the App (for testers)
 
### Access
 
- Use expo go simulator and docker local backend since there is two separate teams that are assigned to work on the same app we cannot touch the prod backend yet without checking with other team as its not safe to touch it thus we are unable to provide an apk or expo go simulator that calls to the prod backend
- **Test accounts:**  
  **User :** testuser1,  testuser2  
  **Password :** testpass123,  testpass123
### Steps
 
1. **Prerequisites:** install Docker Desktop (open and running), Node.js, and an iOS Simulator (Xcode) or Android emulator (Android Studio). **Android only:** install Expo Go for SDK 52 by downloading the Android APK from expo.dev/go and dragging it onto the running emulator.
2. **Clone the repo**: `git clone https://github.com/csc301-2026-f/24-Bellwoods-Capital.git`, then `cd 24-Bellwoods-Capital/backend`
3. In `backend/`, create the environment file: `cp .env.example .env`. Open `backend/.env` and set these four values, leaving the others blank:
```
   DEBUG_DJANGO=TRUE
   DATABASE_PASSWORD=b3llwoods
   DJANGO_SECRET_KEY=any-long-random-string-123
   OPENAI_API_KEY=dummy
```
 
4. **Set up backend**: `docker compose up -d`
5. **Run migrations**: `docker compose exec thrive-app python manage.py migrate`
6. **Set up test accounts, test quests and journeys**: `docker compose exec thrive-app python manage.py shell -c "exec(open('seed_test_data.py').read())"`. It should print "Seeded test accounts, quests, journey and history."
7. **Point the app at the local backend:** In `frontend/contexts/networkingHelpers/`, copy `constants.js.example` to `constants.js` and set `ipv4` to `"10.0.2.2"` (Android emulator) or `"localhost"` (iOS Simulator). Then replace the contents of `BackendURL.js` in the same folder with exactly:
```
   import constants from "./constants"
 
   // Deployed backend url
   // export default url = "https://thrive-testing.herokuapp.com";
 
   // Local backend url
   export default url = "http://" + constants.ipv4 + ":8000";
```
 
8. From `frontend/`, run `npm install`, then `npx expo start --offline -c`. With the emulator running, press `a` (Android) or `i` (iOS).
9. Log in as `testuser1` (password `testpass123`) and follow the key use cases below. **Test filtering before hiding**, since hidden quests are removed from that user's filter results. Log in as `testuser2` (password `testpass123`) to check that hiding is per user.
---
 
## Key Use Cases
 
### 1\. Notifications
 
- **What it does:** Allow notifications to be sent and received(previously it was bugged and not working)  
- **How to try it:**   
  - **Run the app**  
    - Switch to the `notifications` branch.  
    - Run `cd frontend`, then `npm install` and `npm start`.  
    - Open the app on two devices (preferably physical devices for push notifications).  
  - **Get the Expo Push Token**  
    - Log into the app and allow notification permissions.  
    - The app automatically generates and registers an Expo Push Token.  
    - Retrieve the token from the backend or debugging logs.  
  - **Test using Expo**  
    - Visit [https\://expo.dev/notifications](https://expo.dev/notifications).  
    - Paste the device's Expo Push Token.  
    - Enter a test message and click **Send a notification**.  
    - Verify that the device receives the notification.  
  - **Test message notifications**  
    - Log into two different accounts on separate devices.  
    - Open a chat between the accounts.  
    - Send a message from Device A to Device B.  
    - Verify that Device B receives a push notification.  
### 2\. Hiding
 
- **What it does:**   
  - Lets users hide quests they don’t want to see. A hidden quest leaves their Quests tab and moves to a **Hidden Quests** tab, where they can restore it anytime. Hiding is per user, so other users still see the quest.   
- **How to try it:**   
  - Log in and open **Home → Quests**.  
  - Tap the **eye-slash icon** on any quest card.  
  - In the **“Move to Hidden?”** pop-up, tap **Hide quest**. Tap **Cancel** to back out.  
  - The quest disappears from the Quests tab, and a **“Moved to Hidden”** snackbar appears. Tap **Undo** to bring it straight back, or **✕** to dismiss.  
  - Scroll the top tabs right and open **Hidden Quests**. The hidden quest is listed there.  
  - Tap **Restore** on the quest. It leaves the Hidden tab and reappears on the Quests tab.  
  - *(Per-user check)* Log in as a different user: the quest you hid is still on their Quests tab, and their Hidden tab is empty.
### 3\. Filtering
 
- **What it does:**   
  - Lets users narrow the Quests tab by **Time**, **Difficulty** and **Recently completed** (past 24 hours / 7 days / month), alongside the existing **Journey** filter. 
- **How to try it:** 
  - Log in using *testuser1* (username) & *testpass123* (password) and open **Home → Quests**.   
  - Tap the **filter icon** next to the search bar.  
  - Select **one option at a time**, tap **Close**, and check the results against the table below.  
  - Combine filters to narrow results: **Under 5 min \+ Hard** shows only **Short Hard**.  
  - Tap **Reset** to clear every filter.
---
 
## Team and Workflow
 
**Team:** Marcus, Saithan, Siru, Hayato, Ryan, Ivan, Fred, William. **Partner contact:** Robbie.
 
**Sub-teams (D2):**
 
- **Notifications:** Marcus, Tan, Ivan  
- **Hiding:** Fred, Ryan  
- **Filtering:** Hayato, William, Saithan
**Git/GitHub workflow:**
 
- For branches: We had 3 branches each of which were for the user stories we were covering for D2: notifications, filtering, and hiding quests. Within each of those overarching user stories, our subteams determine the issues for those user stories to be completed, and each issue has its own branch.   
    
  Our idea was merging branches upwards. First, the lowest branches for each issue will  then get merged to their user story branch. Once all the issues for a user story have been completed and merged, the user story branch could then be merged into main.   
    
  For example, with the user story of notifications there is an issue of Issue 1: Set Up Expo Push Notifications that has its own branch. After that issue is completed, its branch will be merged into the notifications branch. After all the issues for the notifications user story have been completed and merged into the notification branch, finally the notification branch can be merged into main.     
    
- All changes go through pull requests. Each issue branch gets a PR into its user-story branch, and a teammate from the same sub-team reviews it, then approves it or asks for changes before it’s merged. When a user story is done, a sub-team member opens a PR from the user-story branch into main.
- D2 is tagged `deliverable-2` on main and published as the GitHub release “Deliverable 2”
Task Management: We chose to use GitHub Projects boards to track our progress, with three columns: “To-do,” “In Progress,” and “Completed.” One useful feature is that the board can update automatically based on the changes we do in our Git repository. Which is nice since we already use Git Hub to manage our code. 
 
**License:** Proprietary, all rights reserved by Bellwoods Capital (see LICENSE.md). The partner owns the app and its code, so we kept their existing license instead of adding an open-source one.
 
**Planning docs:** *Stakeholders.txt* and *Planning.md* are in the D1 folder.
 
---
 
## Tech Stack
 
- **Frontend:** React Native / Expo  
- **Backend:** Django REST Framework (Docker \+ Postgres)  
- **Database:** PostgreSQL  
- **Hosting:** Heroku (`thrive-testing`)  
- **Containerization:** Docker-compose  
- **Product Management:** GitHub Boards  
- **Hosting for Repo:** GitHub  
- **Version Control:** Github  
- **Testing:** Jest (frontend), Django Test Framework (backend)  
- **Mobile Builds:** Expo EAS  
- **Push Notifications:** Expo Notifications / Expo Push Service  
- **Internal communication:** Discord  
- **Meetings:** Zoom  
- **External communication(with partner):** Slack  
- **Media Storage:** Cloudinary   
- **Error Monitoring:** Rollbar
## External Dependencies
 
- **Expo Push Notification Service**: delivers push notifications. The app uses expo-notifications and the backend uses exponent-server-sdk.   
- **Heroku**: hosts the backend (thrive-testing) and its PostgreSQL database. Heroku Scheduler runs send\_streak\_reminders every 10 minutes.   
- **Cloudinary**: stores uploaded images and media.   
- **OpenAI API**: powers the in-app chatbot (backend/chatbot).   
- **Gmail SMTP**: sends the app’s outgoing emails.   
- **Main libraries**: React Navigation, React Native Paper, Axios, react-native-gifted-chat (messaging) and Moment on the frontend. Django, Django REST Framework, Gunicorn, WhiteNoise and psycopg2 on the backend.   
- **Testing**: Jest with jest-expo and React Native Testing Library on the frontend, and Django’s test runner on the backend.
---
 
# For Developers
 
## Repo layout
 
- `frontend/`: React Native / Expo mobile app  
- `backend/`: Django REST Framework API (runs in Docker with Postgres)  
- `shell scripts/`: helper scripts for running and building the Expo app  
- `deliverables/`: our course deliverables  
- **DEVELOPER.md**: full developer setup guide  
- **USER-GUIDE.md**: app user guide
## Team docs (Google Drive)
 
Access is controlled by Drive sharing. If you can't open these, ask a team member.
 
- [Drive folder](https://drive.google.com/drive/folders/1PGxpMGBIdsBPDeJxUN8oJoN63Q9o3ODF)  
- [Handoff Document](https://docs.google.com/document/d/1lT2ltz6bKmvuUDvDUWxMr40xEYj21olqnR7dcjOPEJ4/edit)  
- [Links & Credentials](https://docs.google.com/document/d/1067uTB1VKF4kggFZ41SCGV85IhKcTEqSpCmqzpNlDC4/edit)
**All credentials and `.env` values come from the Links & Credentials doc. Never commit them to this repo.**
 
## Frontend quick start
 
```
cd frontend
npm install
cp contexts/networkingHelpers/constants.js.example contexts/networkingHelpers/constants.js
# edit constants.js and set ipv4 to your machine's IPv4 address
npm start   # then press a (Android) or i (iOS) with an emulator running
```
 
- By default the app talks to the deployed Heroku backend. To use your local backend, in `frontend/contexts/networkingHelpers/BackendURL.js` uncomment the `constants` import and the local URL, and comment out the deployed URL.  
- Emulator setup and the optional Node 20.8.1 via NVM: see **DEVELOPER.md › Running the Frontend**.
## Backend quick start
 
Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).
 
```
cd backend
cp .env.example .env
# fill in .env with values from the Links & Credentials doc
docker compose up -d
```
 
- This starts Postgres, pgAdmin ([http\://localhost:5050](http://localhost:5050)) and Django ([http\://localhost:8000](http://localhost:8000)). Migrations run automatically on startup.  
- Set `DEBUG_DJANGO=TRUE` in `.env` for local development. Otherwise Django only accepts `*.herokuapp.com` hosts.  
- Loading real data into the local database, `.env` notes, and troubleshooting: see **DEVELOPER.md › Running the Backend** and **Database Maintenance**.
## Running tests locally
 
```
# backend: from backend/, with the containers running (same tests CI runs)
docker compose exec thrive-app python manage.py test users --verbosity=2
 
# frontend: Jest
cd frontend
npm test
```
 
## CI
 
GitHub Actions workflows are currently off until repo secrets are set up:
 
- `heroku-deploy.yml.disabled`: builds the backend Docker image and deploys it to Heroku (`thrive-testing`).  
- `monthly-xp-reset.yml.disabled`: on the 1st of each month, runs `reset_monthly_xp` on Heroku to reset the leaderboard.  
- `test-backend.yml.disabled`: runs the Django `users` tests against Postgres on pushes to `main`/`develop`/`tests-fixes` and PRs to `main`/`develop`.  
- `frontend-tests.yml`: Jest tests; the whole file is commented out.
To re-enable a workflow, remove `.disabled` from its name, and uncomment `frontend-tests.yml`, after adding the secrets it uses.
 
## Never commit
 
- `.env` files and `frontend/contexts/networkingHelpers/constants.js`  
- Database dumps (`*.dump`, `*.sql`, `db.sqlite3`)  
- The Android signing keystore (`frontend/happinessapp.jks`)  
- APK builds (`*.apk`). Share APKs through the Drive folder instead.
The known files are gitignored, but check `git status` before committing.
 
