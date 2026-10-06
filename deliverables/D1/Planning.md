# Thrive: Happy Habits / Team 24

## Product Details

### Q1: What is the product?

**Description**  
Thrive: Happy Habits is a mobile app for iOS and Android that gives people one short daily exercise designed to make them a little happier and help them move toward a personal goal.

**The Problem**  
Research in positive psychology shows that simple habits can make people measurably happier (e.g., writing down three good things that happened today, calling a friend you have not spoken to in a month, or paying for the coffee of the person behind you in line). The difficulty is getting people to keep doing these habits. These exercises can feel "hokey," and most people stop after a few days because there is nothing concrete to work toward and nobody checking in on them.

**What Thrive Does**  
Thrive turns these exercises into daily "quests" grouped into "journeys," such as a gratitude journey. The app:
- Sends a daily quest and reminds users who have not completed it;
- Connects quests to goals the user has set, since people are more willing to work consistently toward a concrete goal than toward simply "being happier";
- Pairs users with an accountability buddy who can see their progress and encourage them;
- Asks for quick feedback after each quest and uses it to show users more of what works for them; and
- Tracks completion and rating data so that psychologists and researchers who contribute exercises can see how effective they are.

**Typical Use Case**  
A user gets a notification at 9 AM with today's quest, "Three Good Things." They are busy, so they set a reminder for the evening. At 5:30 PM, they open the quest, write their three things, rate how helpful it was, and see their progress through the journey. Their buddy then gets a nudge to leave an encouraging comment.

**Our Partner**  
We are working with Robbie from Bellwoods Capital. Thrive is a passion project for our partner. Previous CSC301 teams have built a working version of the app over several semesters. Our team is not starting from scratch; our job this term is to add features that keep users engaged, fix existing issues, and get the app into the hands of a public test group on the app stores.

**Mockups**  
Our proposed screens are available in the [Figma file](https://www.figma.com/design/5PT8O2VeeBHNxqPASRPYCq/CSC301-Team-24-Mockups).

---

### Q2: Who are your target users?

**Target Users**  
Thrive is for young people, specifically students (full-time or part-time), who want to feel happier through healthier habits but struggle because bad habits (such as poor sleep and doom scrolling) build up over time. These habits become deeply embedded in their routines, creating an overwhelming feeling that they are impossible to overcome and negatively affecting their happiness.

**Persona: Bob**  
Bob is a third-year Computer Science Specialist student taking five courses. He started the year off strong, but one bad day led to another until his sleep schedule became mangled and doom scrolling became a daily occurrence. He knows these habits are harming his mood but cannot find a system that helps him change them.

---

### Q3: Why would your users choose your product? What are they using today to solve their problem/need?

**Current Solutions**  
Many users make a quick mental note, download a generic tracking app such as Streaks, use their phone's reminders or notes app, or put a sticky note on their bedroom wall. They may start with a quick burst of motivation on Sunday and take on too much at once, but as motivation disappears, the habit is quickly replaced by a foundationless routine. After missing a day, they may feel guilty and quit, so the habit never sticks. Worse yet, many students never even try.

**Why Thrive**  
With Thrive, users can start small with easy quests and gradually build up to harder quests. Through reminders, gamification, and positive reinforcement, users can build smaller good habits, especially while the app supports them during those crucial first weeks. Over time, this allows users to build a foundation of good habits and eventually tackle bigger goals.

---

### Q4: What are the user stories that make up the Minimum Viable Product (MVP)?

#### User Story 1: Quest Response Types
- **User Story:** As a user of the app, I want each quest to use a response format suited to its requirements in order to make each quest feel unique and avoid repeatedly typing text responses.
- **Acceptance Criteria:** The user can complete each quest using the response format suited to its requirements and submit their response without repeatedly typing text when it is not necessary.

#### User Story 2: Quest Timers
- **User Story:** As a quest creator, I want to optionally add a timer with a default duration to a quest in order to give users flexibility in how long they spend completing it, while allowing users to remove it on quests where it does not make sense.
- **Acceptance Criteria:** The quest creator can add a timer with a default duration to a quest and remove it when a timer does not make sense for that quest.

#### User Story 3: Recently Completed Quests
- **User Story:** As a user of the app, I want to easily access and redo my recently completed quests in order to repeat quests I enjoyed or want to experience again.
- **Acceptance Criteria:** The user can easily access recently completed quests and choose to redo any of them.

#### User Story 4: Quest Filtering
- **User Story:** As a user of the app, I want to filter quests by journey, favorites, and recently completed quests in order to quickly find quests that match my interests and preferences.
- **Acceptance Criteria:** The user can filter quests by journey, favorites, or recently completed quests and quickly view only the quests that match the selected filter.

#### User Story 5: Completion Animations
- **User Story:** As a user of the app, I want to see completion animations and smooth transitions after finishing a quest in order to receive clear and satisfying feedback that the quest is complete.
- **Acceptance Criteria:** The user sees a completion animation and smooth transition after finishing a quest, clearly showing that the quest has been completed.

**Other Priorities from Robbie:**
- Launch the most current version of the app onto the iOS App Store and Google Play Store.
- Fix known bugs, notably push notifications.

**Partner Review:**  
The user stories were discussed with Robbie during our partner meetings.

---

### Q5: Have you decided on how you will build it? Share what you know now or tell us the options you are considering.

**Technology Stack**  
Our project builds on the existing codebase, which uses **React Native** for the frontend and **Python with Django** for the backend, backed by **PostgreSQL**. The backend is containerized using **Docker**, GitHub Actions handles CI/CD workflows, and **Expo Go** is used for React Native development and testing.

**Architecture**  
The application is divided into several Django apps (users, journeys, progress, achievements, messaging, surveys, chatbot) and frontend views (Home, Library, Community, Shop, Profile).

**Deployment**  
The backend is deployed to Heroku, with GitHub Actions automating testing and deployment. Android builds are produced as APKs and iOS via EAS, targeting release on both the Apple App Store and Google Play Store.

**Third-Party Applications and APIs**  
Heroku, Docker, GitHub Actions, Expo Go, EAS, and GitHub for version control and pull request reviews.

---

## Intellectual Property Confidentiality Agreement

Our team has agreed that we may reference the project and describe the work we completed in resumes, interviews, and other professional contexts, but we will not publish or distribute the project's source code or working software. The project and its related intellectual property will remain with the partner, and our team will keep the source code and working software private after the course.

---

## Teamwork Details

### Q6: Have you met with your team?

**Team-Building Activity:** We played Codenames as a team on Discord on Tuesday, September 29, allowing us to connect and learn more about each other's personalities and thinking styles outside of regular project work.

**3 Facts:**
- **Marcus:** Favourite baseball team is the Toronto Blue Jays.
- **Ryan:** Bench presses 295 lbs.
- **Tan:** Second place in a swimming competition.

---

### Q7: What are the roles & responsibilities on the team?

- **Marcus Bharrat (Full-Stack Developer / Partner Liaison):** Develops and maintains frontend/backend features, debugs integrations, and acts as the primary point of contact with the partner.
- **Tan Siru (Full-Stack Developer):** Develops and maintains frontend/backend features, implements user stories, and handles code cleanup.
- **Saithan Panchaharan (Full-Stack Developer):** Works on custom response types, fixes bugs, and helps deliver testable app builds to the app stores.
- **Ryan Lee (Full-Stack Developer):** Proposes and implements new user stories, fixes bugs, ensures compliance, and aids in store publishing.
- **Ivan Xie (Full-Stack Developer):** Implements quest reminders and notification logic across the frontend and backend stack.
- **Fred He (Full-Stack Developer):** Focuses on user story implementation, app performance, UI polish, and maintaining code quality.
- **William Lai (Full-Stack Developer):** Works across frontend and backend features, supports code maintenance, and ensures consistency across integrated features.
- **Hayato Kukihara (Full-Stack Developer):** Develops and maintains frontend/backend features, implements the quest timer feature, fixes bugs, and supports testing and app store releases.

---

### Q8: How will you work as a team?

- **Partner Meetings:** Weekly on Fridays at 4 PM online.
- **Team Meetings:** Weekly on Fridays immediately following the partner meeting.
- **Key Deliverables:** APK delivered every second Friday (starting October 16); two-week Google Play testing period initiated early.

---

### Q9: How will you organize your team?

- **Communication:** Discord (internal) and Slack (partner).
- **Code Repository:** Git/GitHub.
- **Task Board:** Notion.
- **Prioritization & Tracking:** Priority matrices, milestone-based tracking, and FCFS ticket assignment.

---

### Q10: What are the rules regarding how your team works?

- **Communication:** Regular status updates and daily syncs. Marcus handles partner communications.
- **Collaboration & Accountability:** Notion tracking using Progress, Plans, and Blockers updates. Unresponsiveness is addressed proactively via direct outreach or task redistribution.

---

## Organisation Details

### Q11. How does your team fit within the overall team organisation of the partner?
We report directly to Robbie Lowenstein and work alongside previous team developers, handling both maintenance (bug fixes, code cleanup) and product expansion.

### Q12. How does your project fit within the overall product from the partner?
We chose the most robust existing codebase (Winter 2025 version) as our foundation to implement new features, resolve notification bugs, and publish updated builds to both the iOS App Store and Google Play Store.

---

## Potential Risks & Mitigation Strategies

### Q13. What are some potential risks to your project?
1. **Google Play Store Publishing and Development:** Mandatory 2-week testing period and new store setup alongside feature development.
2. **Broad Project Scope:** Managing multiple partner feature ideas, bug fixes, and cleanups within a single semester.
3. **Multiple Codebases:** Choosing the wrong starter version could waste development time.

### Q14. What are some potential mitigation strategies?
1. **Google Play Store Publishing:** Plan the testing window and release requirements early in the timeline.
2. **Broad Scope:** Prioritize core tasks rigorously and maintain clear, transparent scope discussions with the partner.
3. **Multiple Codebases:** Discuss trade-offs collectively and reach a unified consensus before starting development.
