# Project Planning
## Reviewing Core Requirements
### Ease of Development & Maintainability
The app should use a modular and microservices-based architecture, making it easy to add new features without disrupting existing functionality.
Code should follow best practices with clear documentation to ensure seamless onboarding for future developers.
Leveraging a widely used framework like React Native which is already being used in the app right now can simplify cross-platform development, reducing effort for iOS and Android maintenance.
### Testing & Reliability
A robust CI/CD pipeline should be implemented to automate testing and deployment, minimizing manual intervention and reducing bugs.
Unit and integration testing must be prioritized to ensure stability and reliability, particularly for the algorithm responsible for exercise recommendations.
User feedback mechanisms should be embedded in the app to continuously refine features based on real-world usage.
### Scalability & Performance
The backend should be designed with cloud scalability in mind, for which utilizing PostGreSQL, the current choice in the app, can be key to efficient data management.
Efficient data processing methods, including caching and optimized queries, should be employed to ensure fast response times.
### User-Friendly Distribution
The app should be easily deployable to the iOS and Android stores, ensuring a smooth submission and approval process.
Updates should be managed effectively using Over-The-Air (OTA) update mechanisms, allowing quick bug fixes and feature rollouts without requiring full app store approvals.

By following these principles, the app will be positioned for long-term success, providing a seamless user experience while being easy to develop, test, maintain, and distribute.

### Cross-Platform Availability & Parity  
Ensuring the app is available and fully functional on both iOS and Android is a key priority.  

#### iOS Focus  
Currently, the latest version of the app is not available on iOS. Our partner, Robbie, wants to ensure that the latest version is published on the Apple App Store. Additionally, any future updates made to the app should also be reflected on iOS, ensuring a consistent experience across platforms. This is essential for maintaining feature parity, so iOS users can access the same tools and updates as Android users.  

#### Android Focus  
The latest version of the app is currently available on the Google Play Store. Android represents a large global user base, making it essential for maximizing market reach. Since many potential users prefer Android devices, ensuring that future updates are consistently released on Google Play Store** will help maintain inclusivity and accessibility.  

#### Ensuring Platform Consistency  
To deliver a unified cross-platform experience, we will prioritize maintaining feature parity between iOS and Android. This ensures that users on both operating systems receive the same updates, features, and improvements simultaneously, providing a seamless experience regardless of their device.  

## Mapping User Stories to a Product Plan

![Our Roadmap](images/roadmap.png)

## Establishing a Technical Framework
### Frontend
Given that this is an existing project,  we have to build on top of it and use the existing technical frameworks. It is a logical approach is to continue using this stack rather than switching to a different one. The frontend is built using React Native with Expo as the development framework. Our development must align with this existing tech stack to ensure compatibility and straight forward implementation process.


In our group, several team members have had prior experience with or excited to learn React Native or other mobile application development language. This familiarity and experience will allow us to efficiently build on the existing project.
Technology Stack for the Frontend
1. Framework: React Native (with Expo)
2. Package Manager: Yarn
3. Testing Framework: Jest
Why React Native and Expo?
Most importantly, the project is already built with it. Also, React Native is widely used and well-supported, which makes it easy to find solutions to common problems. Furthermore, Expo simplifies deployment and testing. It provides a set of tools, services, and libraries that make  development easier when it comes to deployment and testing. For example we can instantly test the app in the terminal rather than building and installing a full APK/IPA each time. Finally, cross-platform support is crucial, as the app is developed for both iOS and Android.

Why Yarn?
In our project, Yarn improves dependency management by ensuring faster installs and consistency across development environments.

Why Jest?
In our project,  Jest ensures reliable automated testing by providing a fast  framework for verifying that our components and functions work correctly, helping us catch bugs before deployment.

### Backend
#### Backend Framework: Django

- Our project was already built in Django.
- Django is also good for us because: Django is a mature, Python-based web framework, well-suited for building REST APIs using Django REST Framework (DRF). Meanwhile, all of our group members are very familiar with the Python language itself, so regardless of having prior experience with Django, it will be easy for us to get started.
- It provides built-in features like authentication, ORM, and admin panel, which help in rapid development.

#### Database: PostgreSQL

- Our project already uses PostgreSQL for databases, and we need to build on it.
- It is also good for our team because: PostgreSQL is a robust, open-source relational database system with strong support for complex queries and indexing, making it ideal for storing structured data like user details and metadata of images.
- It integrates well with Django, ensuring efficient query handling and data consistency.
- Everybody has learned or has experience using PostgreSQL in courses like CSC343 Database, or their internships, projects.

#### Image Storage: Cloudinary

- Our project already uses Cloudinary for Image Storage, and we need to build on it.
- Cloudinary specializes in handling image uploads, transformations, and optimized delivery, reducing the backend’s load for these tasks.
- It allows the backend to store only image URLs in PostgreSQL, avoiding the need to store large image files locally.

#### Containerization: Docker

- Our project already uses Docker for containerization, and we need to build on it.
- It is also good for our team since the CSC309 web development course taught us Docker and also let us use it in our project. So most of us have previous experience in it.

### Deployment

#### Hosting Platform: Heroku

- Our project is already deployed through Heroku, and we need to build on it.
- It is also good for our team since: Heroku offers seamless integration for deploying Django applications and supports Postgres as an add-on service.
- It simplifies scaling and monitoring, ideal for small to medium-scale applications.


## Developing a system model

![System Model](<images/system model.png>)

(The above model is given in the documents provided by the previous team)  
Since we are building upon an existing app, we will inherit the architecture that is built by the previous team. We will use React Native for Frontend development, which is compatible with both iOS and Android systems. We will use Django for Backend development and PostgreSQL for Database operations. Cloudinary is used to store the images and videos. Heroku and Docker Container are used for publication of the application. 
We also plan to use new APIs to develop new functionalities in the app, including Google Identity Services (GIP) and  Youtube IFrame Player.

### Frontend classes / components
In the Frontend of the app, functional components instead of classes are the basic code structure in the original app. We will continue to use these in the project for consistency of the code. Also, it seems that React Native has more support for functional development.

The React Native part of the App is planned to contain the components below:
eas.json: Configuration file for generating APK files for deployment.
App.js: The root component that includes parent components (providers) and initializes stack navigation.

#### Navigation:
LoginStackNavigator.js: Handles navigation for authentication-related screens.  
MainStackNavigator.js: Manages navigation for the main app interface after login.

#### Reusable UI and functional components, including:
Fade.js: Animated component that fades child elements in or out.  
ShiftAway.js: Animated component that shifts child elements based on props.  
ScreenWrapper.js: Combines SafeAreaView and KeyboardAvoidingView for proper screen layout with keyboard avoidance.  
QuestCard.js: Displays quest-related information throughout the app.  
ChatQuestCard.js: A smaller version of QuestCard used in chat messages.  
ChatSelectModal.js: A modal for selecting and interacting with chat messages.

#### Contexts (serve the purpose of communicating with the Backend), including:  
BackendURL.js: defines the backend URL for API connections  
Notifications.js: includes functions to send push notifications to devices (sendPushNotification), register the device's Expo push token with a backend server (registerNotificationToken), and request notification permissions from the user (registerForPushNotificationsAsync)  
HomeScreenContext.js: manage shared states for HomeScreen UI (journey and expanded)  
Networking.js: Defines NetworkContext for making API calls to the backend

#### Authentication screens (Login, registration, and start screen):
Authentication.js,
ForgotPassword.js,
LogIn.js,
SignUp.js,
SignUpFacebook.js,
SignUpGoggle.js,
SplashScreen.js,
WelcomeScreen.js

#### Welcome/Tutorials:
WelcomeScreen.js,
Tutorial.js

#### Tabs (main screen of the tabs):
HomeScreen.js,
ExploreScreen.js,
Journeys.js,
Chats.js,
Profile.js

#### JourneyManagement (for managing user journeys):
CreateJourneyScreen.js,
CreateQuestScreen.js,
ManageAllJourneysScreen.js,
ManageJourneyScreen.js,
ManageQuestScreen.js

#### Explore functions (various components under Explore tab):
Playground.js,
Playlist.js,
SharedQuests.js,
UserQuests.js,
Trending.js,
TrendingQuests.js,
Recommendation.js,
RecommendedQuests.js

#### Messaging (chat and communication):
Chat.js,
Friends.js,
DisplayChats.js,
ContactList.js,
addBuddy.js,
seeBuddyRequest.js

#### Settings (User settings and preferences):
SettingScreen.js

#### journey_components (for journeys and quests):
JourneyCard.js,
JourneyIcon.js,
JourneyPopup.js,
JourneyTree.js,
DropJourney.js,
Quest.js,
SumbitQuest.js,
QuestFeedbackScreen.js

#### Reminders (for scheduling and managing reminders):
Settings.js

#### User Statistics (various functions in profile tab, including achievements, quest history and user’s XP):
Achievements.js,
History.js,
XPScreen.js

#### Gamification (daily quest and unlocking quests):
DailyQuests.js,
QuestShop.js,
LockedQuests.js,
Unlock.js

### Backend Classes / Components  

#### User Management & Authentication  
- **User**: Represents a user in the system.  
- **Buddy Requests**: Handles requests between users.  
- **UserMeta**: Stores metadata like experience level, interests, and notification preferences.  
- **Authentication API**: Provides endpoints for login and user account management.  

#### Quests & Journeys  
- **Quest**: Represents individual happiness exercises.  
- **Journey**: A collection of quests grouped together for structured progress.  
- **Progress**: Tracks user completion status for quests and journeys.  
- **Quest_Score**: Stores user ratings for quests.  

Score computations are done in `/journeys/views.py` (see score and score decay documentation).  

#### API Endpoints:  
- `/api/progress/startJourney/<int:jid>/` → Starts a journey for a user.  
- `/api/progress/completeQuest/<int:jid>/` → Marks a quest as completed.  
- `/api/progress/get-streak/` → Fetches the current user streak.  

#### Recommendation System  
- **UserTagScore**: Maps user interests to their quest completions.  
- **Recommendation Algorithm**: Uses a weighted scoring system based on:
  - Feeling Weight (How the user felt after a quest).  
  - Quest Rating Weight (User rating of a quest).  
  - Survey Answer Length Weight (Engagement with the post-quest survey).  
  - Average Score Weight (Across all users).  

##### API Endpoints:  
- `/api/journeys/` → Fetches recommended journeys.  
- `/api/journeys/allquests/` → Fetches recommended quests.  

#### Messaging & Accountability  
- **Chat**: Represents a chatroom between users.  
- **Message**: Individual messages within a chat.  

##### API Endpoints:  
- `/api/messages/send-quest-message/` → Sends a message with a quest completion.  
- `/api/messages/get-messages/` → Fetches user messages.  

#### Gamification & Engagement  
- **XP and Rewards**: Users earn XP based on completed quests and milestones.  
- **Achievement**: Tracks badges and user achievements.  

#### System Integration Components  
- **PostgreSQL Database**: Stores user data, quest progress, messages, and analytics.  
- **Docker**: Used for containerized deployment and managing backend environments.  
- **Heroku**: Used for cloud deployment.  
- **Push Notifications System**: Notifies users about pending quests and messages.  


#### **How These Components Work Together**  
1. **User logs in** → The authentication system verifies credentials via email, Google, or Facebook.  
2. **User selects a journey** → API fetches recommended journeys based on user interests.  
3. **User completes a quest** → The backend updates progress, updates streaks, and calculates a new score.  
4. **Quest completion triggers a message** → If an accountability partner exists, a chat message is sent.  
5. **XP and rewards system updates** → The backend checks if XP thresholds are met and unlocks new quests or badges.  
6. **Push notification reminders** → The system sends reminders for unfinished quests.  

## Dividing the Work Equally

To ensure a balanced distribution of work, we divided the project into three sub-teams, each focused on specific user stories and functional areas. This distribution was made with both front-end and back-end tasks in mind, ensuring that no sub-team was left with minimal contributions. Here’s the breakdown of the sub-teams and their respective responsibilities:

1. Notification + Tutorial Sub-team: Joseph and Homayoun

This sub-team was responsible for implementing and testing the notification system as well as developing a user tutorial for onboarding. These features were crucial for enhancing the user experience, especially in terms of guiding new users and keeping them informed about key app events.

2. Chat + Quest Sub-team: Aarya, Divit, and Aaron

The Chat and Quest sub-team focused on the core communication features and the questing system. They worked on implementing the chat functionalities, as well as integrating the quest-related workflows. Given the nature of the work, this team handled both the front-end UI for user interactions and the back-end logic for data processing and messaging.

3. Journeys + User Auth Sub-team: Kohei and Fatima

The Journeys and User Authentication sub-team worked on building the user authentication system (sign-up, login, etc.) and developing the user journey functionality. This team played a crucial role in ensuring secure and smooth user access while providing an engaging and personalized experience for each user.

### Future Work Distribution:
In the event that one sub-team finds that they have less work or that a particular task needs additional attention, we have a flexible approach for redistribution. Sub-teams with lighter workloads can assist others in tackling their respective user stories, fostering a collaborative environment where everyone contributes meaningfully to the overall project.


# Sub-Teams
### Notification + Tutorial Sub-team: Joseph and Homayoun

#### Joseph (Backend, Frontend)
Implemented a new page where tutorial videos from youtube are shown. Issue: Need to look more into the bug about scrollable screens, since I’m not familiar with the library the previous team was using.

#### Homayoun (Frontend)  
Fixed the bug for Journey Title too long. Initially when a Journey’s title was more than a few letters, it would be crunch on the top and ending with dots . It would like : Title of Jou………        So I fixed this bug. I also wanted to fix the bug of no message showing up when removing a journey, but I wasn’t able to recreate this bug. It might have been fixed by the previous team. It took me a very long time to setup frontend and backend, but I was able to do so, so that worked well. Also I was able to find the source of my bug by going through the files and come up with a solution. What didn’t work was the fact that I couldn’t recreate bug 2. It might be because the bugs listed in the handoff we got wasn’t updated. I will make sure to pick another bug to fix for later. Also the other challenge I had was the fact that it took me so long to find the file that I had to change. I should have looked into the handoff document so that it wouldn’t have to had to waste that much time. For future deliverables I will make sure to read more documentation before writing code. Note that the project was already implemented and we had to fix existing bugs before adding new features. I chose frontend because I have had experience with React before and ReactNative is very similar, and I wanted to explore frontend development for mobile applications.


### Chat + Quest Sub-team: Aarya, Divit, and Aaron

#### Aarya (Backend, Frontend)
During this phase, I worked on fixing a bug in the New Quest creation flow, where extremely large numeric descriptions caused UI overflow and broke the layout. The issue stemmed from users being able to input excessively long numerical values without any restrictions, leading to formatting issues in the display.  

To fix this, I:  
- Added input validation to restrict numeric descriptions to 10 digits max.  
- Restricted input to numbers only to prevent non-numeric entries.  
- Ensured proper text wrapping so that long text is displayed correctly within its container.  

One of the biggest challenges was setting up the project environment, which took longer than expected. There were dependencies and configurations that required debugging before I could begin working on the actual bug fix.  

One key takeaway from this phase was that project setup can take time, so ensuring everything is configured correctly before diving into implementation is crucial. Debugging UI issues also requires checking multiple files, not just the most obvious one, as the root cause can sometimes be in a different component than expected. Additionally, validating user input early helps prevent UI-breaking layout issues, ensuring a smoother user experience.  

Throughout this process, I also realized the importance of understanding git workflows to avoid unnecessary conflicts and streamline collaboration. Now that the project is fully set up, future deliverables should be more efficient, allowing for a stronger focus on refining features and fixing bugs without setup-related delays. To improve my workflow, I will also prioritize reading more documentation upfront to better understand existing code and dependencies before making changes.  

#### Guoxiang (Aaron) Zhao (Frontend)
During this phase, I worked on improving the performance of key features in chat page, mainly fixing an important bug: sharing finished user-created quest to chat group which did not work before.

I found this issue is caused by the variable that used to decide which model of db should be used to get this quest, was actually not transmit to this page level. There are some major logic losses in this process of page transferring. Figure out where it is lost is time consuming.

Changes Made
However, I found another way to solve it: the model Quest and SubmittedQuest actually have different parameters, a key diff between them is: submitted quest always have a parameter called user_name. So I let the decide step based on this parameter instead of is_user_quest. This solved the issue. 

#### Divit (Backend)
During this phase, I worked on improving the performance of the chat feature, specifically fixing the issue where contacts in the new chat option menu took too long to load. Previously, users experienced 6+ second delays when trying to see their contacts, which impacted the responsiveness of the chat functionality.  

To address this issue, I:  
- Optimized how contact data is processed and displayed to ensure smooth rendering.  
- Implemented caching mechanisms so that contacts load instantly when revisiting the page.  
- Modified the data retrieval strategy to handle contact lists in smaller chunks, preventing UI lag.  


### Journeys + User Authentication Sub-team: Fatima and Kohei

#### Fatima (Frontend)

During this phase, I focused on enhancing the user experience by implementing a feature to dismiss the keyboard when tapping outside the input fields on the
SignUp screens. The solution involved wrapping the ScrollView in a TouchableWithoutFeedback component to detect taps outside the input fields, triggering
Keyboard.dismiss() to hide the keyboard. 

A key lesson learned during this phase was the importance of proper setup and understanding of existing code before diving into problem-solving. The setup took
longer than expected, and I had to seek assistance from previous developers to get everything in place, which ultimately delayed progress by about a week.
However, once the setup was complete, addressing the bug and implementing the solution was relatively straightforward. In future deliverables, I will allocate
more time to setup and ensure better communication with the team to avoid delays.

#### Kohei (Backend)
Issues Found:
- Docker unable to complete build process because it fails at installing some Python dependencies
- Django API handling runtime error 
- Frontend requests causing system freezes
- Edge cases not properly handled, such as journeys length = 0
- Network request error 

Solutions Implemented:
- Updated requirements.txt for correct dependencies
- Fixed view.py with proper import statements
- Enhanced error handling in Networking.js and HomeScreen.js to remove freeze
- Managed git history for better version control

# Team
## Foundation
Our project is based on an existing project, where the frontend, backend, database, deployment tech stack, and related dependencies have already been established. Therefore, in the early stages of the project, we confirmed a common foundation, which included: continuing to use the existing tech stack, ensuring that the new features we plan to add do not require additional dependencies, and standardizing our overall coding format and style (such as capitalizing the first letter of variable names, maintaining blank lines between logical blocks, and promptly removing console.log statements used for debugging). We held multiple meetings with our partners to confirm their primary expectation for our current project phase: resolving critical bugs in the app to ensure smoother operation. Only after that would we begin expanding new functionalities.

## Sub-team contribution
At this stage, our core objective is to identify and resolve most of the major bugs in the current app. Our partner categorized the key bug types into three core modules: Notification + Tutorial, Chat + Quest, and Journeys + User Authentication—a division based on the app's architecture and functionalities.

We organized our team into three corresponding subgroups, each responsible for monitoring, summarizing, and resolving bugs within their assigned module. Each group successfully completed the bug fixing for their respective module. Finally, we conducted a joint code review using pull requests to integrate the new code seamlessly.

## Overall progress
We have now completed the major bug-fixing phase and will confirm the updates with our partner in the next meeting before releasing a new version of the app to the app store. As of now, we have successfully completed Phase 1 of our roadmap.

Moving forward, we will begin developing multiple new features simultaneously, as outlined in the roadmap. The implementation of these new features and modules will be our primary focus in the upcoming phases.

## Challenges
The core technical challenge we encountered stemmed from the fact that we were working on an existing project with an unfamiliar environment. As a result, when we attempted to follow the project handoff documentation to set up the frontend, backend, and database environments, we faced significant obstacles and were unable to successfully run and test the software locally using Expo Go on our mobile devices. These challenges included, but were not limited to: virtual environment setup issues, local database setup problems, Docker execution errors, and dependency conflicts.

We realized that the handoff instructions contained inaccuracies and did not fully ensure a successful setup. Therefore, we had to identify and resolve these issues independently. To address the prolonged setup challenges and lack of progress, we took the following measures:

- Held multiple meetings with our partners and previous developers to gain a better understanding of the environment and architecture, and to ask critical questions.
- Summarized the issues and conducted internal discussions to explore potential solutions.
- Tried multiple approaches to troubleshoot and resolve the problems.
Ultimately, despite the extended time required, we successfully overcame these challenges.
