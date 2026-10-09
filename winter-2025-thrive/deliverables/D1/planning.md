# YOUR PRODUCT/TEAM NAME
> _Note:_ This document will evolve throughout your project. You commit regularly to this file while working on the project (especially edits/additions/deletions to the _Highlights_ section). 
 > **This document will serve as a master plan between your team, your partner and your TA.**

## Product Details
 
#### Q1: What is the product?

This product is a mobile app designed to enhance users' happiness and fulfillment through daily, goal-oriented assignments rooted in positive psychology. It addresses the challenge of motivating individuals to invest consistently in their happiness by combining scientifically-backed exercises with engaging goal-pursuit strategies. The app encourages users to take small, actionable steps toward greater well-being, while also aligning with their personal aspirations.

The app delivers quests that include activities like expressing gratitude, practicing mindfulness, fostering social connections, engaging in physical movement, or reducing screen time. For example, users may be prompted to "Write down three good things that happened today," "Call a friend you haven’t spoken to in a while," or "Buy coffee for the person behind you in line." These exercises are designed to be simple yet impactful, supported by research in positive psychology.

Beyond individual use, the app leverages social features to keep users engaged. Users can add buddies to provide mutual encouragement, feedback, and accountability. It also enables users to share their experiences and progress within a supportive community. Additionally, the app allows users to upload new exercises and modules, enabling a crowdsourced expansion of content driven by expert contributions and user creativity.

The app can also serve a dual purpose as a research tool for psychologists, wellness professionals, and academics. It tracks valuable metrics such as user engagement, completion rates, time to completion, user ratings, and reported happiness improvements. This data can be used both to optimize the app’s content and to contribute to psychological research on interventions that enhance well-being. Ultimately, the app aims to create a meaningful, customizable, and engaging path to greater happiness for individuals while supporting professionals in their practice and research.



#### Q2: Who are your target users?

Our target users fall into three main groups:
 * Self-Help Enthusiasts: Adults aged 18–45 who are already happy and interested in self-improvement, goal-setting, and personal growth. These users often consume books, podcasts, or apps about productivity, mindfulness, and positive psychology.
   * Persona: Emily, age 29, is a marketing professional who practices journaling and meditation but struggles to maintain consistency. She uses wellness apps and wants a fun, interactive way to boost her happiness.

* Professionals in Psychology and Wellness: Psychologists, life coaches, and wellness practitioners seeking tools to recommend to clients or gather data for research purposes.
  * Persona: Dr. Michael, age 42, is a psychologist who incorporates positive psychology exercises into his practice and needs a tool to measure outcomes and assign tasks to his clients.

* Researchers and Academics: Scholars exploring the effectiveness of interventions in positive psychology and goal pursuit. This group values the app’s data tracking and customizable modules for experimentation.
  * Persona: Dr. Priya, age 35, is a university researcher studying the impact of gratitude exercises on well-being, interested in using the app to gather insights.


#### Q3: Why would your users choose your product? What are they using today to solve their problem/need?


Our app bridges the gap between self-help and actionable goal-setting, meeting the needs of users in a way existing solutions don’t.
* For Self-Help Enthusiasts: While tools like meditation apps (e.g., Calm, Headspace) or journaling platforms exist, they often focus narrowly on mindfulness or gratitude alone. Our app’s comprehensive, customizable approach combines multiple positive psychology exercises, goal tracking, and accountability, providing an all-in-one solution.
     * Advantages of our app: Saves time by offering personalized suggestions, increases motivation through social features. The users can also choose to create their own quests and journeys to complete or share.
* For Professionals in Psychology and Wellness: Current tools like paper-based assignments or general wellness apps lack data-tracking and client-specific customizability. Our app simplifies exercise delivery, monitors progress, and provides measurable outcomes, supporting their professional goals.
     * Advantages of our app: Allow professionals to create personalized quests for clients or for research purposes. The app also improves client outcomes and provides access to a community for collaboration and content sharing.
* For Researchers and Academics: While research tools exist, they often involve manual data collection and limited user engagement. Our app provides a dynamic, real-world setting to test interventions, paired with robust data collection.
    * Advantages of our app: Offers a scalable platform for research, automates data collection, and ensures high-quality insights through user feedback and engagement metrics.

By integrating social features, goal-setting, and personalized recommendations, we expect the app to transforms self-improvement into a fun, meaningful, and effective experience, making it a compelling choice for all target groups.


#### Q4: What are the user stories that make up the Minumum Viable Product (MVP)?

![user story approval](./images/user-stories-approval.png)

In this project, we were provided with an existing app and its source code. As a result, some of our user stories focus on improving and enhancing existing features rather than introducing entirely new functionality. This reflects the reality of many real-world projects where teams often work on improving the stability, scalability, and user experience of a product that has already been launched. 

1. As a socialite, I want a better chatting experience so that I can connect with others seamlessly and intuitively.

* Acceptance Criteria:
  * When the user opens the chat screen, chats should be organized by most recent messages at the top.
  * A new "+" button in the chat UI should be created so that when the user taps it, a modal should appear with options to add buddies, connect with Thrive users, create a new group chat, or invite a friend to Thrive.
  * When the user accesses their phone’s contacts, the app should load the contacts list quickly, reducing lag time.
  * Given the group chat creation feature, when the user selects multiple friends, they should be able to successfully create a group chat.

  ![user story 1](./mockups/user-story-1.png)

2. As a phone user, I want to be able to use the latest version of the app on the Apple App Store and Android Play Store so that I have access to new features and fixes.

* Acceptance Criteria:
  * Given the user has an Android phone, when the user searches for the app in the Android Play Store, the latest version should be available for download.
  * Given the user has an Apple phone, when the user searches for the app in the Apple App Store, the latest version should be available for download.
  * The app should meet the guidelines and requirements for both the Apple App Store and Google Play Store for successful listing.

3. As a user, I want a more robust app so that bug fixes are taken care of.

* Acceptance Criteria:
  * Given the app’s backend and frontend code, unit tests should be written so that all features function as expected and edge cases are caught.
  * Given the list of known bugs from testing or previous implementations, when a fix is applied, it should resolve the issue promptly and prevent recurrence in future releases.


4. As a user, I want to log in using my email, Google or Facebook account so that I can access the app quickly without creating a new account. 

* Acceptance Criteria:
  * Given the login form, when the user enters their email instead of a username, the system should allow login if the email and password match a valid account.
  * Given the login screen, when the user selects "Login with Google," they should be redirected to Google's authentication page and logged into the app upon successful authentication.
  * Given the login screen, when the user selects "Login with Facebook," they should be redirected to Facebook's authentication page and logged into the app
    upon successful authentication.
  
  ![user story 4](./mockups/user-story-4.png)


5. As a new user, I want a tutorial to guide me through the app's features so that I can learn how to use it effectively. 

* Acceptance Criteria:
  * When the user opens the app for the first time, they should see an onboarding tutorial explaining the core features (e.g., choose a journey, complete quests). 
  * Tutorials should be context-sensitive, appearing the first time the user accesses a new feature (e.g., add quest to your playlist, creating a group chat, sharing quests).
  * The user should be able to skip the tutorial and have the option to re-enable it later from the settings.
  * When the tutorial is triggered, users should see a YouTube video embedded within the app that explains how to use the feature effectively.

  ![user story 5](./mockups/user-story-5.png)


6. As a user, I’d like to be notified if someone messages me and reminded to complete my quests so that I stay engaged with the app.

* Acceptance Criteria:
  * Given the user’s settings, when a new chat message is received, they should be sent a push notification to alert them.
  * Given the user has pending quests, when a specified time passes (e.g., one day), they should be sent a reminder notification to complete the quest.
  * Given the user has completed their quests, no notifications should be sent out about quest completion
  * Given the notification preferences, when the user opts to disable notifications, the app should respect their choices and stop sending unnecessary alerts.

  ![user story 6](./mockups/user-story-6.png)


7. As a user, I want to earn rewards with my XP so that I feel motivated to progress and have fun while engaging with the app.

* Acceptance Criteria:
  * Given the user’s XP level, when the user reaches a milestone, they should unlock a reward such as a badge, emblem, or token.
  * When the user’s XP reaches a certain level, they should be able to unlock special quests and limited-time challenges that offer additional rewards.
  * Given the reward section, when the user opens it, they should see a list of locked and unlocked rewards along with the XP required to unlock each item.

![user story 7](./mockups/user-story-7.png)



8. As a user, I want a tailored experience so that quests are recommended to me based on my interests and completed quests.

* Acceptance Criteria:
  * The existing algorithm should be improved so that given the user's completed quests and interests, it should recommend quests that align with their preferences and past activity.
  * When a user views their quest list, they should see a section labeled "Recommended for You," featuring quests tailored to their activity.
  * Given the user’s settings, they should have the option to toggle personalized recommendations on or off.

![user story 8](./mockups/user-story-8.png)



#### Q5: Have you decided on how you will build it? Share what you know now or tell us the options you are considering.

Architecture
* Languages & frameworks: React Native, Django, PostgreSQL
* Tools: Heroku, Cloudinary, Docker

![architecture](./images/architecture.png)

Deployment
![deployment](./images/deployment.png)


----
## Intellectual Property Confidentiality Agreement 

5. You will only reference the work you did in your resume, interviews, etc. You agree to not share the code or software in any capacity with anyone unless your partner has agreed to it.

----

## Teamwork Details

#### Q6: Have you met with your team?

Icebreakers: 
![icebreakers](./images/icebreakers.png)

Our team met online over zoom to participate in a fun and engaging team-building session. We began with lighthearted icebreakers, which helped us get to know each other beyond academic and technical discussions. Each team member shared personal stories, hobbies, and interests, allowing us to connect on a more personal level. The session focused on non-academic topics, creating a relaxed and enjoyable environment where everyone could share freely. We were able to set a positive tone for our collaboration moving forward. A team photo was taken and is attached below. 

Some fun/interesting facts from our team:
* Aaron: Huge fan of Manchester City, however has never played soccer before.
* Divit: Published a fantasy book in the 11th grade. 
* Aarya: Aarya’s highschool gym teacher coached Steph Curry when he was in high school.


#### Q7: What are the roles & responsibilities on the team?

* Backend: The backend developer provides secure user management, APIs and persistence with PostgreSQL to push and pull quest-related data to and from the frontend. Additionally, work with Frontend to implement a chatting functionality. Optionally, develop an algorithm to improve the recommendation.
* Frontend: The frontend developer will fix the bugs on the existing app, including the lagging loading of contact information, frequent low responsiveness, etc. Additionally, they shall integrate a more refined chatting functionality. Adding functionalities such as push notifications
* DevOps: The DevOpput s developer is going to get familiar with the development, deployment and testing of the app. 
* Database: Devise schemas for convenient, maintainable and scalable data retrieval from the frontend and the backend. 
* Project Manager: Consistently coordinate the team to deliver the tasks on time. 

Frontend developer
*  Fatima Jangda, Joseph Su , Homayoun Elyasi, Guoxiang Zhao

Backend developer  
* Guoxiang Zhao, Aarya Bhardawaj, Divit Singh, Kohei Leung

Database dev:  
* Homayoun Elyasi , Aarya Bhardawaj

Project Manager: 
* Fatima Jangda

Partner Liason: 
* Fatima Jangda

Homayoun Elyasi (Database): I have experience designing the frontend of  web applications before, but I wanted to add to my experience by learning React Native and learn about mobile applications as well. It would also be a valuable experience for my upcoming internship.

Kohei Leung (Backend): I have more familiarity with Python (around 7/10) than Javascript (4/10). I have experience in providing Restful API, but never really properly learned about database and authentication, so I want to learn it. 

Guoxiang Zhao (Backend): Next.js, and Node.js. Additionally, I completed the 309 Web Development course and worked on the Scriptorium web app project. My personal projects also include building a personal portfolio website with React and recreating the Netflix website.

Joseph Su (Frontend): I have sufficient experiences working with web apps in my past internship, in both frontend and backend, and also worked with databases. 

Aarya Bhardawaj (Backend, Database): Back-end frameworks like Django and Flask. In addition, my coursework and projects in machine learning have provided me with practical experience in applying AI/ML to real-world problems.

Divit Singh (Backend): Quite experienced in working on mobile and other Android-based applications.
I also have a reasonable level of knowledge with SQL, having done technical interviews that had questions relating to databases and queries.

Fatima Jangda (Frontend, Project Manager): I have extensive experience working with React in multiple internships and building web applications.



#### Q8: How will you work as a team?

Describe meetings (and other events) you are planning to have. 
 * When and where? Recurring or ad hoc? In-person or online?

We use Discord for internal communication.
Firstly, we have a slack channel where we communicate with the team as well as the product owners. We also have meetings whenever we have to discuss and make
decisions as a team. We also have recurring meetings every Thursday at 4pm over Zoom.

 * What's the purpose of each meeting?

Mostly meetings are for decision making purposes.
There is a chance of having scrum meetings as well.

 * Other events could be coding sessions, code reviews, quick weekly sync meeting online, etc.
 * You should have 2 meetings with your project partner (if you have one) before D1 is due. Describe them here:

We had one meeting where everyone introduced themselves as an ice breaker exercise. Then, Robert gave background information about the application. He also gave us some tasks to do before the next meeting. The tasks increased our familiarity with the applications and gave us a chance to identify bugs and areas for improvement. We made a list of user stories and decided the person responsible for each one. 

We had another meeting with Robert where we gave feedback on our experience with the application. Robert gave feedback on what user stories to choose from and gave priority to each one. The new modified list of the user stories were assigned to each group member.

  

#### Q9: How will you organize your team?

List/describe the artifacts you will produce to organize your team. (We strongly recommend that you use standard collaboration tools like Linear.app, Jira, Slack, Discord, GitHub.)       

We use Discord for our internal communications as a team.  We use Slack to communicate with Robbie and other people who have previously worked on this app.


 * Artifacts can be To-Do lists, Task boards, schedule(s), meeting minutes, etc.
 * We want to understand:
   * How do you keep track of what needs to get done? (You must grant your TA and partner access to systems you use to manage work)

We will use JIRA tickets  or Github issues.

   * **How do you prioritize tasks?**

The tasks are prioritized based on Robbie's plan and if two tasks are of equal priority to him, a task that is a blocker (preventing some other task from being completed), it would be prioritizied further.
   * How do tasks get assigned to team members?
We assigned the tasks in the Planning MD document (this document) based on preference and experience


   * How do you determine the status of work from inception to completion?
We will use JIRA tickets  or Github issues.

#### Q10: What are the rules regarding how your team works?

 * What is the expected frequency? What methods/channels will be used?

Expected frequency: twice a week as a team (tutorial, outside of tutorial) 
We will meet during the tutorial (Zoom) and weekly meetings (Discord) on Thursdays at 4pm.


 * If you have a partner project, what is your process for communicating with your partner? Who is responsible?

We communicate with our partner via Slack. Team members generally discuss before communicating with the partner to ensure consistency in what we share with him
and avoid confusion or mixed messaging. Any team member currently facing an issue will inform the group on Discord and then send a message to Robbie on Slack.

* How are people held accountable for attending meetings, completing action items? What is your process?

Attendance is recorded 10 minutes into the meeting to account for delays. If someone hasn’t shown up, they are pinged on Discord as a reminder, and anyone not
attending generally provides a reason for their absence. Such individuals catch up via meeting notes and are messaged regarding their responsibilities assigned
to them during the meeting they missed.

 * How will you address the issue if one person doesn't contribute or is not responsive?

If a person is consistently absent from meetings and/or does not contribute to the project, they will be contacted via mail or Discord to understand the reasoning behind their absence. They will also be informed of outstanding tasks. If there is no response or continued delay in completing tasks, we will connect with the TA and inform them of the situation for further advice.


#### Q11. How does your team fit within the overall team organisation of the partner?

Our team is well-suited to play a product development role, focusing on enhancing and completing the app's features to bring it to a live testing stage. With a
strong foundation in software development and user-centric design, we are equipped to address the technical challenges of refining the app and adding meaningful
functionality.

We are confident in our ability to collaborate effectively with the partner’s technical lead. Several team members have hands-on experience with API
integration, scalable architectures, and modern frameworks like React and React Native, gained through internships at companies such as Accedo, HKT, and Amazon.
Our familiarity with Docker, backend frameworks, and Agile workflows will also enable us to quickly adapt to the existing codebase and build upon the foundation
laid by the previous semester’s team.

Given that Robert Lowenstein, the primary contact, has no technical knowledge, our ability to communicate complex solutions clearly will ensure alignment between the partner's vision and implementation. 

Team members with experience in UI/UX design from academic coursework and projects will prioritize creating intuitive and engaging features, such as the buddy system and tailored assignments, to enhance user experience and retention.

We see our role as pivotal in developing and refining new features. This includes creating personalized algorithms for exercise recommendations, leveraging our knowledge of machine learning, and building social features like the buddy system using our expertise in API development. Additionally, we will conduct rigorous testing to prepare the app for deployment to test groups, ensuring a stable and polished product.

Our technical versatility, strong collaboration skills, and eagerness to learn make us an excellent fit for this project. With our collective experience in software development and our enthusiasm for contributing to a meaningful application, we are prepared to help bring this project closer to its vision of positively impacting users' lives.


#### Q12. How does your project fit within the overall product from the partner?

We are working on expanding the functionality and improving the user experience of the Thrive mobile application that uses positive psychology and gamification to increase user happiness and fulfillment. By addressing both functional and experiential aspects of the app, our contributions help transform the existing MVP into a polished, user-ready product. Our team will be focusing on:

Enhancing Key Features:
* We have created prototypes for new features and improvements based on user stories. These prototypes are available in the mockup. We will be responsible for adding gamification elements, to motivate user engagement, and add chat functionality enhancements to foster better connections.
* Using user-centric design principles, we have also  proposed a tutorial system to onboard new users effectively and provide context-sensitive guidance.

Building Robust Infrastructure:
* Addressing backend and frontend stability through unit testing and bug fixes ensures that all features perform reliably and edge cases are caught.
* Fixing a key bug in notifications and improving functionality to handle quest reminders and chat alerts.

Implementing Personalization:
* By creating an algorithm, we are tailoring quest recommendations based on users' interests and completed activities. This personalized approach increases relevance and encourages continued app usage.


Partner and Team Contributions:

Along with the partner contributing and providing guidance on the high level ideas along with the direction of the application, two previous developers who worked on the app continue to provide guidance on the current MVP and its architecture. Our team will take full ownership of features such as chat enhancements, gamification, notifications, and tailored recommendations. Additionally, we ensure that the app meets the requirements for listing on the Apple App Store and Google Play Store.

Success for this project is defined by the delivery of polished, scalable features such as enhanced chat functionality, gamification elements, and tailored quest recommendations, all integrated with the existing MVP along with reliable unit testing. The app must meet all requirements for submission to the Apple App Store and Google Play Store.


## Potential Risks

#### Q13. What are some potential risks to your project?

1. During discussions with our partner, they requested that we develop a push algorithm for the mobile app, which recommends quests users are likely to be interested in based on their previous preferences. This feature carries certain uncertainties. Since we have limited experience in this area, we are unsure whether the development difficulty of this new algorithm is manageable, whether it can be completed within the given timeframe, and how to approach and achieve this goal. While we have negotiated with the partner, they are insistent on having this feature. We are likely to encounter unforeseen challenges during its development.
2. For this software, we are building upon the previous team's work and enhancing it. The partner has requested an overall UI improvement, but this is a relatively abstract requirement, as we cannot fully grasp what the partner envisions as their ideal UI.
3. This software enhancement involves improving an existing app that has multiple complex and fragmented versions, making organization challenging. Additionally, the partner requires us to conduct a comprehensive unit test for the entire software and release a more refined version on the App Store by the end of the project. However, we cannot easily confirm whether our final output will meet industrial standards or whether our testing will cover every possible scenario, as there may be many details, features, and edge-case code left by the previous team that we are unaware of and might overlook in testing.


#### Q14. What are some potential mitigation strategies for the risks you identified?

For the algorithm development issue, we will try to find and learn from open-source recommendation algorithms and apply them. If no suitable options are
available, we will attempt to develop our own push algorithm. This will take time, and we lack prior experience, but we will share useful learning resources
within the team and actively seek help from the teaching team to meet the requirements.

For abstract requirements, such as improving the overall UI, we will engage in participatory design by maintaining ongoing communication with the partner during the design process. We will continuously collect feedback to ensure the UI meets the partner's expectations.

For the complex organization of versions and detailed testing, we will thoroughly study the software's workflow and codebase to ensure we cover as many details as possible. Additionally, we will maintain consistency throughout the development process.
