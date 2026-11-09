# Individual Contributions — Deliverable 3

---

## Animations

### Marcus

**Role:** Implement the animations + liaison

**Contributions:**
- **Implementation (PRs #8, #25):** Worked on the animations for the acceptance of a buddy request, and on the creation of a quest. I also needed to make sure there wasn't any lag during the animation.
- **Mobile Testing:** Tested animations on my phone and Android simulator to make sure that the animations displayed correctly and weren't laggy.
- **Code Review (Issues #60, #68, #75):** Reviewed a teammate's code and provided feedback about giving insights to potential issues. Some examples are:
  - "Journey completion check also removes the active progress, what happens if the backend says completion but the network response is lost." (Issue #60)
  - "I reviewed the CI/CD pipeline. The automated tests and quality checks seem covered, but the rubric also needs timeout-minutes on every job, which looks like it's currently missing." (Issue #68)
  - "It's also great that you included support for reduced motion, responsive sizing, and cleanup to prevent issues." (Issue #75)
- **Client Communication:** Communicated with the client about the setup needed to start getting ready to upload the app to the Google Play Store, explained what needed to be done, and what is required from the client.
- **Team Coordination:** Helped coordinate and split the task/issues within the animations team and provided documents to complete D3, such as a D3 planning doc, slides for the presentation, etc.
- **Note Taking:** Took notes for client meetings, TA meetings, and our own group meetings.
- **AI Tool Usage:** I used OpenAI Codex to assist with implementing the animations frontend, including code generation and modification based on my instructions. It helped develop tests. Codex was used throughout the implementation process.

### Tan

**Contributions:**
- **Implementations (PRs #75, #77, #84):** Implemented the animations for the confetti quest completion animation and confetti journey completion animation. Added accessibility labels throughout the quest components.
- **Testing:** Tested the animations on iOS/Android simulator. Made sure the animation was smooth and not laggy. Made sure the animation was visually pleasing. Made sure the animation was responsive and matched the screen sizes.
- **Code Reviews (PR #62):** Reviewed the leaderboard and Welcome Back animations, identifying edge cases involving monthly rank resets, asynchronous requests, and potential accessibility issues on smaller screens. Reproduced several bugs through regression tests and suggested improvements to prevent outdated leaderboard data and incorrect animations.
- **Team Coordination:** Helped in brainstorming animation ideas and deciding which animations we wanted to implement. Helped split the tasks evenly among team members.
- **Client Communication:** Communicated and explained to partner about possible changes to the live production database.
- **External Communication:** Reached out to the other team working on the same app to communicate our backend changes and plan any coordination needed to ensure the backend is smoothly updated to avoid any major conflicts between differences in changes between our two teams.
- **Non-Functional Requirements:** Added accessibility labels throughout the quest components.
- **AI Tool Usage:** I used OpenAI Codex to help implement quest and journey completion celebration animations based on specific instructions on what files it should work on, what not to touch without my explicit information, how large of a scope each prompt should work on, and also what permissions it has, and making sure the animations are component based, and what accessibility attributes and labels should be added. Codex was used throughout the implementation process.

### Ivan

**Contributions:**
- **Repo Setup (PRs #1, #2, #3):** Moved the latest version of the Thrive app into our repo and removed the previous teams' leftover files. Took database dumps and the signing keystore out of the repo, turned off the CI workflows until their secrets are set up, and wrote the README's Getting Started section.
- **Streak Reminder Logic (Issue #5, PR #11):** Wrote the backend logic that decides who gets a streak reminder: their streak is about to break, their alert time has passed, and they have reminders turned on. Added per-user timezone and reminder settings, plus API endpoints to read and update them.
- **Streak Reminder Scheduling (Issue #6, PR #20):** Built the `send_streak_reminders` command, which sends each eligible user at most one reminder a day through Tan's sending service. Also made the app send the phone's timezone at login, so reminders go out at the right local time.
- **Testing:** Wrote 23 backend tests and 3 frontend tests for streak reminders.
- **Code Reviews (PRs #8, #12, #25):** Reviewed teammates' notification PRs. Found a bug where push tokens never registered when a saved login was restored (#25), and asked for fixes to the push token model and migrations (#12).
- **AI Tool Usage:** I used Claude Code to help implement the streak reminder backend, tests and test fixes, and to draft PR descriptions and code reviews. I reviewed and tested its changes before committing.

---

## Profile Customization

### Ryan

**Role:** Implement profile customization (bio, pronouns, private/public profiles) and the improved Undo, and integrate the sub-team's features

**Contributions:**
- **Improved Undo (PR #73):** Undo now puts a hidden quest back in its exact position instead of reloading and reshuffling the whole list (my follow-up issue from D2). Added guards against double-taps and duplicate restores after Fred's review. While combining Undo with Fred's shop, found and fixed a bug where purchased quests and normal quests could share an ID, making Undo match the wrong quest. Wrote 20 frontend tests.
- **Bio (Issue #74, PR #78):** Added a 150-character profile bio with backend validation and clear error messages, a character counter in Edit Profile, and bios on other users' profiles (fixed other users' bios not loading). Wrote 12 backend and 11 frontend tests.
- **Pronouns (Issue #88, PR #92):** Added Instagram-style pronoun tags (up to 4, 10 characters each) with trimming and case-insensitive duplicate removal, shown next to the user's name. Fixed long pronouns pushing the Edit button off-screen. Wrote 16 backend and 22 frontend tests.
- **Private/Public Profiles (Issue #90, PR #97):** Added a Private Profile switch under a new Privacy section in Settings. Non-friends only see the name, bio and pronouns, and the backend never sends the hidden level, stats and achievements. Wrote 15 backend and 21 frontend tests.
- **Bug Fix (Issue #94, PR #96):** While testing on Expo after merging, found that saving a bio and pronouns together silently erased one of them, because each request overwrote the whole profile row. Reproduced it with a regression test, then fixed it by saving only the changed field.
- **Frontend Tests (Issue #53, PR #85):** Wrote 16 frontend tests for the hide button, Restore button and Undo snackbar, including double-tap cases.
- **Mobile Testing:** Tested every feature on Expo Go (Android emulator) against a local Docker backend with two test accounts. Wrote 135 tests in total this deliverable (45 backend, 90 frontend).
- **Code Review (PRs #70, #72):** Reviewed and tested Fred's shop fix (#72) locally, and traced 3 failing backend tests to old, already-skipped tests rather than his change. Documented the CI-bypass merge of #70 with local test results while the organization's Actions minutes were used up.
- **Post-Redesign Testing:** Re-checked all my features after Ivan's UI redesign, found that double-tapping "Hide quest" hides twice and breaks Undo's position, and opened issue #105 with steps to reproduce and a tested fix for D4.
- **Integration:** Created our sub-team's feature branch and coordinated prepping and confirming the readiness of merging the shop, Undo, bio, pronouns and privacy features into it, running both full test suites locally after each merge (158 backend and 275 frontend tests passing at the end) and testing with Expo Go on a temporary merge.
- **Presentation & Client Communication:** Presented the "Upcoming Client Feedback & Next Steps" slide and demoed our sub-team's features (shop, Undo, bio, pronouns) at the D3 presentation. Took Robbie's feedback on private profiles and designed the three-level privacy model (public, friends only, only me) for D4.
- **Planning:** Wrote and scoped the profile customization issues. Cancelled pinned quests (#86) because it overlapped the existing statistics, and moved badges and Member Since (#89, #93) and showing a user's quests (#91) to D4.
- **Report:** Wrote Section 3 (Before vs. After), with test counts from running both suites at the D2 tag and on the merged D3 code.
- **README:** Added the how to test the improved Undo, profile bio/pronouns and public and private profiles section to the README.
- **AI Tool Usage:** I used Claude Code (Anthropic) throughout D3, set up to show code in chat rather than edit the repository, so I applied and committed every change myself while reading through each line and understanding it. It explained Django and React Native concepts, laid out design options for me to choose from and modified strategies and designs, drafted code and tests that it first checked in a scratch copy, reviewed my changes before each commit, and helped draft PR descriptions and my report section. I tested every feature on Expo Go, which is how I caught bugs such as the bio/pronouns save conflict and an empty Public Quests card showing on private profiles.

### Fred

**Contributions:**
- **Shop Purchasing Frontend (PR #72):** Updated the purchase flow to refresh quests and coin balances after success, remove the purchased shop card, and keep cards visible when purchases fail. Handled overlapping IDs between normal and purchased quests so filtering, hiding, and favourite actions affect the correct quest.
- **Shop Purchasing Backend (PR #72):** Updated the quest endpoints so purchased quests appear in the main Quests list and are removed from the current user's shop. Added transaction handling and an ownership check to prevent repeat purchase requests from charging twice.
- **Testing:** Added 6 backend tests and 8 frontend tests covering purchases, failed requests, repeated purchases, ownership, list updates, and overlapping IDs. Ran these alongside the existing quest-card, filtering, and hiding tests.
- **Code Review (PR #73):** Reviewed the improved Undo implementation and reproduced issues involving incorrect restoration positions, duplicate cards, and favourite icons resetting after Undo.
- **Code Review (PR #78):** Reviewed the user-bio implementation and ran its 23 tests. Identified an existing save-flow problem where the editor closes before saving finishes, even when the request fails.
- **Mobile Testing:** Ran the merged demo branch in the iOS simulator using Expo Go against a local backend. Seeded normal and purchasable quests and a test account with 5,000 coins for manual testing.
- **Issues and PR Documentation:** Created issue #71 and PR #72, linked the PR to close the issue, and documented the changes, validation, and existing purchased-quest completion limitation.
- **AI Tool Usage:** Used Codex to help implement and debug the purchasing changes, generate tests, review teammates' PRs, and prepare issue and PR descriptions. I set the scope, reviewed the changes, requested revisions, and manually tested the purchasing flow.

---

## Log-In

### Saithan

**Contributions:**
- **Google Sign-In Backend (PR #64):** Added a social-login endpoint (`google_auth.py`) that verifies the Google ID token and then finds, creates or reactivates the user. It only accepts verified Google emails, keeps disabled accounts disabled, retries safely if two sign-ups happen at once, and returns clear errors.
- **Google Sign-In Frontend:** Built `GoogleSignInButton.js` and wired it into `Networking.js`, LogIn and SignUp1. It hides itself in Expo Go or when config is missing, so it can't crash the app.
- **Cloud Setup:** Configured the Google Cloud OAuth consent screen and the Web, Android and iOS clients.
- **Build Fixes:** Fixed the native build problems so the button works in a native build.
- **Testing:** Wrote 21 backend tests (new and returning users, fake or unverified tokens, disabled accounts, simultaneous sign-ups, Google being down) and 23 frontend tests (button visibility, success and cancel paths, error alerts). I ran both full suites locally before each PR.
- **Code Review (PR #79):** Reviewed William's login redesign and left 4 comments (loading spinner, replacing the private `request._full_data`, a case-insensitive email check, removing Google/Apple from SignUp2). He fixed all 4.
- **Test Fixes:** After #79 merged, found that 13 frontend tests were failing, because CI doesn't run on PRs into `log-in`. I fixed them by updating the tests to match William's new login screen: the tests now fake the font loader (needed for the new password eye icon), expect the new "Remember me" behaviour, and use a login response that includes the username. I ran 159 frontend and 62 backend tests to confirm everything passed.
- **Code Review Response:** Addressed Hayato's review comments on my PR (disabled accounts, button on LogIn, Google/DB error handling). I decided to defer age and sex for Google users to D4 and explained that it was too large of a scope to handle for D3.
- **Mobile Testing:** Tested Google Sign-In on the iOS simulator against a local Docker backend with seeded test accounts.
- **Presentation and Report:** Presented Reflection & Lessons Learned at the D3 presentation, and wrote the Reflection section of the report.
- **AI Tool Usage:** I used Claude Code to help build and debug Google Sign-In, write tests, fix the 13 broken tests, review PR #79, and draft my report section. I set the scope of each task, made the design decisions, reviewed every change, and ran both test suites before pushing.

### William

**Contributions:**
- **Sign-In Improvements (PR #79):** Improved the sign-in and sign-up flow by allowing users to sign in with either their email or username. Added a "Remember Me" option and a password visibility toggle, and redesigned the layouts of both screens to make them clearer and easier to use. Also wrote backend tests for the updated sign-in functionality.
- **Code Review Follow-up (PR #79):** Addressed Saithan's review comments on my PR and made further improvements to the sign-in and sign-up flow based on the feedback.
- **Code Review (PR #76):** Reviewed the "Continue with Apple" implementation for iOS, including the related frontend, backend, and test files. Looked into how the authentication flow worked to check for potential issues and make sure the implementation was reliable. Also manually tested the UI and authentication flow on the iOS simulator against a local Docker backend.
- **Presentation and Report:** Presented the "Reflection & Lessons Learned" section at the D3 presentation. Also wrote the Reflection section of the project report, discussing the lessons learned from D3 and how they connect to our plans for D4, and helped organize the project documentation.
- **AI Tool Usage:** I used OpenAI Codex to help me understand the existing React and JavaScript code behind the sign-in and sign-up flow before making changes. After understanding the existing implementation, I wrote the code myself and used Codex to help generate tests, debug my code, and work through issues raised in code review. I reviewed all suggestions and manually tested the final implementation myself.

### Hayato

**Contributions:**
- **Apple Sign-In backend (PR #76):** Added `POST /api/auth/apple/`, which checks that the identity token really came from Apple for this app, then finds, creates, or links the Thrive account. It follows the same rules as Google sign-in: only a verified email is accepted, a disabled account stays disabled, an account that was never activated is activated, two sign-ups at the same time do not create two users, and an email already linked to a different Apple ID is rejected.
- **Apple Sign-In frontend (PR #76):** Built `AppleSignInButton.js` and wired it into the login screen and `Networking.js`. On iOS it uses Apple’s own button, which the App Store requires when Google sign-in is also offered. The button hides itself on Android, in Expo Go, and when the native module is missing, so it cannot crash the login screen. Cancelling the Apple sheet does nothing. Any other failure shows an alert, and username, password, and Google sign-in still work.
- **Testing:** Wrote 22 backend tests (new and returning users, linking an existing email, bad or expired tokens, the wrong app, unverified email, disabled accounts, Apple being unreachable, and two sign-ups at once) and 11 frontend tests (button visibility, a successful sign-in, cancel, and error alerts).
- **Code review (PR #64):** Reviewed Saithan’s Google Sign-In. Commented on disabled accounts, putting the button on the login screen, and what happens when Google or the database fails. He fixed those. Collecting age and sex for social sign-up was left for D4 because it was too large for this deliverable.
- **Mobile testing:** Tested Continue with Apple on the iOS simulator against a local Docker backend. Expo Go cannot show the button, so this was a development build. Signed in with a real Apple Account and confirmed the app opened Home as that user.
- **Test instructions:** Wrote the TA steps for a new Apple user, a returning Apple user, and cancelling the Apple sheet.
- **AI Tool Usage:** I used Cursor to help implement Continue with Apple, write the backend and frontend tests, and work through the iOS simulator setup. I decided that Apple accounts should follow the same rules as Google sign-in, reviewed the changes, and tested the real Apple sheet on the simulator.
*(To be added)*
