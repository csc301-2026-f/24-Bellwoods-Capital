# Thrive/Radiant Software Developer Guide
> NOTE: This is intended for developers who want to contribute to the app. Not a developer? [See the user guide](./USER-GUIDE.md).

## Development requirements
The application is built using Python and Django for the backend, with React Native powering the frontend. It uses PostgreSQL as the primary database. The backend is containerized with Docker and deployed on Heroku.

For DevOps, Docker, GitHub Actions are employed for CI/CD workflows and Expo Go is used to streamline React Native development and testing.

### Project Architecture
<img width="1600" height="689" alt="architectureDiagram" src="https://github.com/user-attachments/assets/f1f17ff8-deb0-485f-b970-d02ba76c5185" />

**You must have Python and Node.js installed to continue.**

## Running the Backend

### Environment Setup
1. In the `backend` directory, create a copy of `.env.example` and remove `.example`.
2. Go to the Heroku dashboard (Robbie will give you the credentials):
    - find the thrive-testing container, go to settings, and select 'Reveal Config Vars'
    - paste everything into `.env` **except** DATABASE_URL
    - EMAIL_HOST_PASSWORD will contain spaces, replace them with `-`
3. Create a Python virtual environment and run `pip install -r requirements.txt`.
    - note: since the backend is containerized, your development environment does not actually affect anything. Installing dependencies will just make your code editor happy.


### Launch the Backend
Install Docker Desktop first if you do not have it: https://www.docker.com/products/docker-desktop/

In the `backend` directory, run `docker compose up -d`.
- django is now running at http://localhost:8000
- pgadmin is now running at http://localhost:5050

<details>
<summary>First Time Database Setup (Optional but Recommended)</summary>

1. Sign into pgadmin using these default credentials found in the `compose.yaml` file:
    - email: `admin@example.com`
    - password: `password`
2. Connect pgadmin to your docker postgres instance:
    - right click `Servers` and register a new server
    - give it a name in the `General` tab
    - fill in the `Connection` tab with the following:
        - Host name/address: `postgres`
        - Port: `5432`
        - Maintenance database: `happiness_db`
        - Username: `bellwoods`
        - Password: `b3llwoods`
    - hit save and pgadmin should be connected
3. After connecting the database to pgadmin, right click on `happiness_db` to open the query tool and run:
    ```
    DROP SCHEMA public CASCADE;
    CREATE SCHEMA public;
    GRANT ALL ON SCHEMA public TO postgres;
    ```
   This will wipe the database, so we can import new data.

4. Find `latest.dump` supplied in the `backend` directory, or create a new dump of the production database using these commands:
    ```
    heroku run python manage.py migrate --app thrive-app
    heroku pg:backups:capture -a thrive-testing
    heroku pg:backups:download -a thrive-testing
    ```
   You will need to log into Heroku.
5. Use `docker cp <path/to/latest.dump> backend-postgres-1:/latest.dump` to copy the dump file into the postgres container.
    - Your postgres container should be named `backend-postgres-1`, but if it isn't for some reason, find the name using `docker ps` and use that instead.
6. Open Docker Desktop, go to the `Exec` tab in your postgres container, and run this command:
    ```
    pg_restore --verbose --clean --no-acl --no-owner -h localhost -U bellwoods -d happiness_db latest.dump
    ```
7. Now you should have a local copy of the Thrive database.
</details>


## Running the Frontend
1. Go to the `frontend` directory and run `npm install`. This will install all the dependencies in `package.json`.

2. Go to `frontend/contexts/networkingHelpers/`, duplicate `constants.js.example` and remove `.example`. Enter your machine's ipv4 address in `constants.js`. This file is gitignored.

3. Next, since this is a mobile app, we will need to install a mobile emulator to run the frontend during development.

   Mac only: Install [Xcode and add a new iOS simulator ](https://developer.apple.com/documentation/safari-developer-tools/adding-additional-simulators). Alternatively, install an [Android emulator](https://developer.android.com/studio) of your choice and add a new device.

3. Make sure the emulated mobile device is running. Next, go to the `frontend` directory and run `npm start`. Wait for the server to load, then enter `a` or `i` for Android or iOS emulated devices, respectively.

   This will install Expo Go on the emulated device if it is the first time running the frontend.

<details>
<summary>(optional) Download and activate Node 20.8.1 using NVM. Try this if the frontend server is having issues.</summary>

**WINDOWS:**
1. Download NVM
2. Open installer & command shell as administrator
3. In command shell enter ```nvm -v``` to ensure ```nvm``` has been installed
4. Install node.js v20.8.1 using the following commands
   ```
   nvm install 20.8.1
   nvm use 20.8.1
   ```

**MAC:**
1. In the shell run:
   ```curl -o- htttps://raw.githubusercontent.com/nvm-sh/nvm/v0.39.1/install.sh | bash```
2. Restart the shell then install node.js v20.8.1 by running:
   ```
   nvm install 20.8.1
   nvm use 20.8.1
   ```
</details>


## Developing the Backend
This guide assumes basic familiarity with the Django framework.

The backend application is split into many Django apps: achievements, chatbot, inbox, journeys, progress, questdata, survey, surveydata, and users. Below is a description of the main apps and the backend systems it is responsible for.

<details>
<summary>achievements</summary>

This app is responsible for modelling and updating a user's achievements, which are displayed on the profile page.
</details>

<details>
<summary>chatbot</summary>

The chatbot app is responsible for user-to-chatbot interaction. It provides models for chatbot conversations and endpoints to interact with the chatbot.
</details>

<details>
<summary>inbox</summary>

The inbox app is responsible for user-to-user messaging. This is a completely separate system to the chatbot app. This app includes models for messages and chat rooms, and endpoints for message sending, updating messages, etc.
</details>

<details>
<summary>journeys</summary>

The journeys app is responsible for quest and journey management. This includes models for different types of quests and journeys, and views for CRUD operations and other logic.
</details>

<details>
<summary>progress</summary>

The progress app is responsible for tracking the completion of quests and journeys. Not to be confused with the journeys app, which is used to manage the quests and journeys. The models represent a user's progress with a journey or quest, and views update progress, such as completing a quest.
</details>

<details>
<summary>users</summary>

The users app is responsible for user management. The user model holds account details and models relationships between users, quests, journeys, etc. Views provide functionality such as account creation, account management, buddy management, etc.
</details>


### Database Maintenance
Database issues may arise since the docker postgres instance lives outside of version control. So, the database schema only ever moves forward when switching through branches and applying migrations.

The `latest.dump` file in the `backend` directory is a copy of the production database created on August 11th, 2025. If migrations fail after a git merge, consider resetting the database to `latest.dump` and reapplying migrations.

<details>
<summary>If there is an issue with latest.dump or the Summer 2025 team's migration files</summary>

An earlier dump in `backend/data/dumps/july4th2025latest.dump` is provided. This is a copy of the database before the Summer 2025 team made any new migrations.

**note**: Migration 0011 in the users app is bugged with this dump and must be faked using `python manage.py migrate users 0011 --fake`. Django thinks the unique constraint on phone numbers does not exist, but it does. The likely reason for this is that a previous team added the unique constraint and then deleted their migration file.

</details>

Currently, leaderboard resets are done through github actions executing a script. If the script fails, the leaderboard may fail to reset for that month. To force a monthly reset, in the backend container execute "python manage.py reset_monthly_xp --force" to force reset the leaderboard. Note that this should only be done if absolutley necessary.

## Developing the Frontend
The frontend uses React Native. Note a combination of Class and Functional components are used throughout the app. Please aim to use functional components during future development.

### Home
The `HomeScreen` displays the featured Quests and Journeys of the Thrive Application. Here, the user can view all pre-made featured Quests and Journeys, view the daily generated AI Quests, and view any currently active journeys that the user started.
<details>
<summary><b>Home: Main Screens and Components:</b></summary>

- `FeaturedQuests`: Displays all pre-made Quests under the *Quests* tab using a FlatList. Allows for searching by name and filtering by Quest name and genres.
    - `QuestCard`: Component that renders every Quest, including its description, image, favourited status, etc.
    - `QuestDetails`: Component that renders the image, title, detailed description, survey question, etc. of every Quest
- `FeaturedJourneys`: Displays all pre-made Journeys in the *Journeys* tab using a FlatList.
    - `JourneyCard`: Component that renders every Journey, including its description, image, favourited status, etc.
    - `JourneyDetails`: Component that renders the image, title, detailed description, Quest list, etc. of every Journey
- `DailyQuests`: Displays daily AI-generated Quests in *AI Quests* tab
    - `AIQuestCard`: Component that renders AI Quest details
- `ActiveJourneys`: Displays the list of all current active journeys started by the user in the *Active* tab. If there is at least one active journey, then this will be the first tab of the home screen; otherwise, it will be the last tab, with the *Quests* tab replacing it as the first tab.
    - `JourneyProgressCard`: Component for each journey showing progress, “expand details,” and “show quests” in *My Journeys* tab
- `Profile`: Shows user details including their profile information, achievements earned and their user statistics. Additionally, the Settings can be accessed from the Profile Screen
    - `Profile`: Shows and allows the user to change details like their profile picture, display name, username, phone number, and email under the *Overview* tab. The `isFriendProfile` prop is passed as False.
    - `UserStatisticsScreen`: Shows statistics regarding the user’s usage of the app under the Stats tab
        - `StatisticsCard`: Component that takes in statistics for a certain property and shows additional details. Details are passed as props.
    - `Achievements`: Lists all user achievements. Notifies the user after completing a new achievement.
    - `Settings`: Change app contrast and theme modes, handles daily reminders, password reset, and options to manage account data
</details>


### Community
The `Community` page has two tabs, the *Social* tab, which displays all Chats the user is part of, their Friends, and their Friend Requests. It also has the *Leaderboards* tab which showcases the Friend Leaderboard and the Global Leaderboard for the users of the app.
<details>
<summary><b>Community: Main Screens and Components:</b></summary>

**Social**
- `Chats`
    - `DisplayChats`: Shows all chats and group chats the user is part of.
    - `CreateGroupChat`: Form and member select screen for creating a group chat when the pencil icon is clicked
    - `Messages/Chat`: Messages and details for each Chat shown in `DisplayChats`
    - `GroupSettings`: Group and member management options for each group chat when the settings gear is clicked
    - `AIChatbot/Chats`: Messages and clear history option for the chat with the AI Chatbot

- `Friends`
    - `Friends`: Lists all Friends
    - `Profile`: Shows the selected Friend’s profile with their publicly shared Quests when the `isFriendProfile` prop is passed as True
    - `addBuddy`: Page to add new Friends by username and invite contacts from the user’s Contact List
        - `ScreenWrapper`: Renders a view not covered by navigation bars, tabs, and other ancestor views

- `Requests`
    - `seeBuddyRequest`: Lists all Friend Requests. Refetches the requests periodically

**Leaderboard**
- `Global`
    - `GlobalLeaderboard`: Lists the top 50 users ranked by the amount of XP they earned for the current month. Users can view the ranking of the current month and the previous month.
- `Friends`
    - `FriendsLeaderboard`: Lists the top 50 friends of the user ranked by the amount of XP they earned for the current month. Users can view the ranking of the current month and the previous month.
</details>


### Library
The `LibraryScreen` displays all of the Quests and Journeys pertaining to the user. This includes showing Quests and Journeys viewed, created, and favourited the user and Quests and Journeys shared to the user by the user's friends.
<details>
<summary><b>Library: Main Screens and Components:</b></summary>

- `UserQuests`: From `UserQuests.js`, contains “Create New Quest” button and FlatList of created quests in *Quests* subtab under the *Created* tab
    - `QuestCard`: Component that renders every Quest, including its description, image, favourited status, etc.
- `UserJourneys`: From `UserJourneys.js`, contains “Create New Journey” button and a FlatList of created journeys in *Journeys* subtab under the *Created* tab
    - `JourneyCard`: Component that renders every Journey, including its description, image, favourited status, etc.
- `SharedQuests`: From `SharedQuests.js` in *Quests* subtab under the *Shared* tab
- `FavouriteQuests`: Displays favourited Quests via FlatList in *Quests* subtab under the *Favourites* tab. The user can add Quests to this list by pressing the favourite button in any Quest Card
    - `QuestCard`: Component used by FlatList in *FavouriteQuests*
- `FavouriteJourneys`: Displays favourited Journeys via FlatList in *Journeys* subtab under the *Favourites* tab. The user can add Journey to this list by pressing the favourite button in any Journey Card
    - `JourneyCard`: Component used by FlatList in *FavouriteJourneys*
- `History`: Shows the user’s Quest history
</details>


### Shop
The `ShopScreen` provides locked quests that the user can purchase using coins earned from completing quests.
<details>
<summary><b>Shop: Main Screens and Components:</b></summary>

- `ShopItemCard`: FlatList of all items in the shop under the Quests tab
    - `ShopQuestCard`: similar to ‘QuestCard’ but additionally has a greyed out card and an “Unlock for x 🪙 ” button when the quest is locked
</details>


### General Info
General information regarding certain components, contexts, and stacks within the app.
<details>
<summary><b>General Screens and Components:</b></summary>

- Starting a Quest from any `QuestCard` variant takes you through the following screens:
    - `QuestDetails`: Contains more detail regarding each Quest including instructions, difficulty, etc
    - `QuestFeedbackScreen`: Requests user feedback and rating after completing the Quest from `QuestDetails`
    - `shareQuest`: Allows the user to share their response/success with their Friends
- `Contexts/Networking.js`: Manages states and communication with the backend
- `networkingHelpers/notifications`: Handles notifications for chats, buddy requests, etc
- `navigation/MainStackNavigator.js`: Handles navigation for each tab screen
</details>


## Testing Infrastructure
Running tests has been automated using Github Actions. Backend tests will run on any pull request made to merge a branch to either `main` or `develop`. Additionally, any pushes made to `main` or `develop` will trigger these tests to run. The workflow for this action can be found in `.github/workflows/test-backend.yml`.

## Deployment
![deploymentDiagram](https://github.com/user-attachments/assets/d6249963-d9f6-4d86-95df-60bbc1accd35)
- **Frontend:** Use ```eas build -p android --profile preview``` to build an APK, or ```eas build -p ios --profile preview4``` for iOS ad-hoc provisioning. You will need to install the EAS CLI.

- **Backend:** First, create a Github repository secret for the `HEROKU_API_KEY` found on Heroku. Then, use the Heroku Deploy action on the branch you would like to deploy.

  If the Github action fails, these commands can be used for a manual deployment to Heroku:
    - `heroku git:remote -a app-name` - This creates a Heroku remote so it would only need to be done once.
    - `git push heroku main` - This actually deploys onto Heroku. Note that the heroku.yml file needs to be in the root of the repository.
 
