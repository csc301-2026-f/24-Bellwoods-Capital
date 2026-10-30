# Individual Contributions – Deliverable 2

## Notifications

### Marcus

- **Role:** Implement the front end for the notifications + liaison
- **Contributions:**
  - **Frontend Implementation (PRs #8, #25):** Worked on the notifications frontend, including push notifications displayed in the phone's notification center and navigation to the app when a notification is tapped.
  - **Firebase Configuration:** Troubleshot a Firebase issue caused by an incorrect JSON credential file. Worked with the client to get the correct permissions to solve the issue and manually uploaded the updated credential file to resolve the issue.
  - **Mobile Testing:** Tested notifications on my phone to make sure that push notifications appeared correctly and that tapping them navigated to the app.
  - **Code Review (Issue #5):** Reviewed a teammate's code and provided feedback during the notifications development process.
  - **Client Communication:** Communicated with the client about the Firebase integration issue, explained what needed to be fixed, and provided the necessary changes to solve the issue.
  - **Team Coordination:** Helped coordinate and split the tasks/issues within the Notifications team.
  - **Note Taking:** Took notes for client meetings, TA meetings, and our own group meetings.
  - **AI Tool Usage:** I used OpenAI Codex to assist with implementing the notifications frontend, including code generation and modification based on my instructions. Codex was used throughout the implementation process.

### Tan

- **Contributions:**
  - **Push Token Storage (PR #12):** Created the `PushToken` Django model to store and manage users' Expo Push Tokens.
  - **REST API (PR #12):** Implemented authenticated endpoints to register and unregister device tokens.
  - **Notification Sending Service (PR #19):** Integrated the Expo Push API to send notifications to users across multiple registered devices.
  - **Error Handling (PR #19):** Implemented automatic retries, error handling, and deactivation of invalid device tokens.
  - **Testing:** Wrote backend unit tests for token registration, notification delivery, and failure scenarios using Django's testing framework.
  - **Code Reviews (PRs #8, #25):** Reviewed teammates' frontend notification implementations, identifying integration issues and a React state synchronization bug affecting push-token registration.
  - Helped explain the high-level architecture of the project.
  - Helped coordinate and split the tasks/issues within the Notifications team.
  - **AI Tool Usage:** I used OpenAI Codex to help implement backend and frontend features based on specific instructions on what files it should work on, what not to touch without my explicit information, how large of a scope each prompt should work on, and what permissions it has. Codex was used throughout the implementation process.

### Ivan

- **Contributions:**
  - **Repo Setup (PRs #1, #2, #3):** Moved the latest version of the Thrive app into our repo and removed the previous teams' leftover files. Took database dumps and the signing keystore out of the repo, turned off the CI workflows until their secrets are set up, and wrote the README's Getting Started section.
  - **Streak Reminder Logic (Issue #5, PR #11):** Wrote the backend logic that decides who gets a streak reminder: their streak is about to break, their alert time has passed, and they have reminders turned on. Added per-user timezone and reminder settings, plus API endpoints to read and update them.
  - **Streak Reminder Scheduling (Issue #6, PR #20):** Built the `send_streak_reminders` command, which sends each eligible user at most one reminder a day through Tan's sending service. Also made the app send the phone's timezone at login, so reminders go out at the right local time.
  - **Testing:** Wrote 23 backend tests and 3 frontend tests for streak reminders.
  - **Code Reviews (PRs #8, #12, #25):** Reviewed teammates' notification PRs. Found a bug where push tokens never registered when a saved login was restored (#25), and asked for fixes to the push token model and migrations (#12).
  - **AI Tool Usage:** I used Claude Code to help implement the streak reminder backend, tests, and test fixes, and to draft PR descriptions and code reviews. I reviewed and tested its changes before committing.

---

## Hiding 

### Fred

- **Role:** Built UI support for hiding quests, viewing hidden quests, and updating quest lists when quests are hidden or restored.
- **Contributions:**
  - Added the Hidden Quests tab and a dedicated screen (PR #10).
  - Connected the screen to the hidden-quests getter, with loading and empty states (PR #24).
  - Made hidden quests disappear immediately from the main list and stay hidden after reloading (PR #32).
  - Updated both quest lists after restoration so restored quests move back to the main list (PR #35).
  - Added a confirmation popup with Hide and Cancel actions before hiding a quest (PR #44).
  - **Code Reviews (PRs #17, #30, #45):** Reviewed the hidden-quest state, hide button, and Undo implementations for consistency with the existing quest flow.
  - **AI Tool Usage:** I used Codex to understand the inherited Django/React Native codebase, plan changes, and help implement the quest-hiding interface. It drafted code for the Hidden Quests screen, fetching and displaying hidden quests, updating quest lists after hiding or restoring, and the confirmation popup. It also helped write backend filtering tests, debug the local setup, and run the app in the iOS simulator. I reviewed the changes, tested the flows, and requested revisions before committing them.

### Ryan

- **Role:** Implemented the backend for hiding quests (per-user hidden state and endpoints), and the frontend hide, restore, and undo interactions.
- **Contributions:**
  - **PR #17:** Added per-user hidden quests through a many-to-many `hidden_quests` field on the user, with authenticated endpoints to hide a quest, unhide a quest, and get a user's hidden quests. Wrote Django tests for the hiding functions.
  - **Code Reviews (PRs #10, #24, #32, #35, #44):** Reviewed and tested Fred's PRs locally on the Android emulator against a local backend.
  - **PR #30:** Added a hide button (an eye with a slash), only displayed on the Quests page, and the `hideQuest` network call, following the Figma design.
  - **PR #33:** Added a restore button on the Hidden Quests tab and the `unhideQuest` network call, following the Figma design.
  - **PR #45:** Added a "Moved to Hidden" snackbar with Undo and dismiss, shown after a quest is hidden. Opened a follow-up issue to make Undo restore the quest's exact position instead of reshuffling the list.
  - **Merging into main (PR #47):** Resolved merge conflicts between the hiding feature and the filtering sub-team's changes so both features work together. Resolved a migration conflict.
  - **Docker Setup:** Set up Docker for local backend testing on Expo Go (Android) with test quests and test accounts, and for the demo presentation.
  - **Planning:** Broke the hide-quest user story into sub-stories with Fred and wrote the issues for the follow-up Undo work.
  - **Documentation:** Added to the README.
  - **AI Tool Usage:** I used Claude Code (Anthropic) throughout. It explained the inherited Django/React Native codebase and its concepts, walked me through where each change belonged, reviewed my code and teammates' PRs, and helped debug the Docker and Postgres setup. I wrote most of the feature code myself with its guidance. It drafted parts of the code (including the initial backend tests, the hidden-quests getter, and the Undo snackbar logic), which I then adapted, tested, and committed.

---

## Filtering 

### Saithan

- **Role:** Implemented the Time, Difficulty, and Recently Completed filters for the Quests tab's Filter Quests popup.
- **Contributions:**
  - **Time & Difficulty Filters (PR #14):** Added Time (under 5 / 5–14 / 15+ min) and Difficulty (Easy / Medium / Hard) filters to the Filter Quests popup, plus a reusable `FilterSection` chip component used by every filter section.
  - **Recently Completed Filter (PR #16):** Added a "Recently completed" filter (past 24 hours / 7 days / month) that uses the user's quest completion history to show quests finished within the selected time window.
  - **Merge Conflict Resolution:** Resolved merge conflicts between my filter PRs and William's Others/Reset/search changes so all filters, including the Reset button, worked together.
  - **Code Review (PRs #22, #27, #41):** Reviewed and merged William's filtering PRs, and merged the finished filtering feature into main.
  - **Testing:** Manually tested the filters in the iOS simulator to verify that each option and combination of filters showed the correct quests.
  - **Team Coordination:** Helped coordinate and split the tasks within the filtering team between three group members and clarified any doubts that came up.
  - **AI Tool Usage:** I used Claude Code to help with implementing the filters, which included code generation, resolving merge conflicts, and explaining the codebase to myself in simple terms. Despite this, I reviewed and tested all generated code to see that it works before submitting my PRs.

### William

- **Role:** Implemented the Other Journey filter, filter reset, and search improvements for the Quests tab.
- **Contributions:**
  - **Other Journey Filter (PR #22):** Added an option to filter quests by other journeys in the Filter Quests popup.
  - **Reset Filter and Search (PR #27):** Added a Reset button to clear selected filters and a clear button for the search field. Fixed the search logic so search and filters work together correctly.
  - **Code Reviews (PRs #14, #40):** Reviewed Saithan's time and difficulty filters and suggested ways to integrate them with the Reset button. Reviewed Hayato's tests for both implementations and suggested improvements to make them more robust.
  - **Testing:** Manually tested the filters and search in the Android emulator to verify the new options, Reset button, and combined search and filtering.
  - **AI Tool Usage:** I used OpenAI Codex to understand the existing React and JavaScript codebase, including how the relevant files and components worked for search and filtering quests. After learning how the existing code was organized and how the filter and search logic worked, I chose the files that needed changes and wrote the code myself. I also used Codex to help debug issues I could not solve and find possible improvements. I reviewed and tested the final code myself.

### Hayato

- **Role:** Code review, testing, and quality assurance for the Quests tab's filtering features.
- **Contributions:**
  - **Filtering Tests (PR #40):** Added tests for the filtering implementations to verify expected behavior and improve reliability. Incorporated feedback from teammates to strengthen test coverage.
  - **Code Reviews (PRs #14):** Reviewed the Time and Difficulty filters, examining filtering logic, edge cases, and input validation. Identified potential issues with invalid estimated time values and suggested improvements.
  - **Code Reviews (PRs #16):** Reviewed the Recently Completed filter, checking how quest completion history was processed and whether the filter integrated correctly with the existing filtering functionality. Examined edge cases involving completion timestamps and filter reset behavior.
  - **Team Collaboration:** Collaborated with teammates during the code review process, provided feedback on implementations, and helped identify potential issues before merging.
  - **AI Tool Usage:** Used ChatGPT to assist with understanding the codebase, analyzing pull requests, identifying potential bugs, and developing testing and review strategies. Reviewed the suggestions before applying them to the project.
