# D3 Product Evolution Report

**Thrive: Happy Habits** · Team 24 · Partner: Bellwoods Strategic Capital

---

## 1. What Needed to Improve

### Gaps after D2

After D2, we still needed to work on animations, login options, profile customization, and bugs we found while going through the app. We chose these areas based on Robbie's feedback and our own testing, focusing on issues that affected how people would use the app.

For login, we wanted to support Apple, Google, and email sign-in so users could choose a method that worked for them. Profile customization was another area to improve, allowing users to make their profiles feel more personal.

We also returned to animations, something Robbie had asked us to work on at the start of the project. This remained a priority alongside the concerns he raised in our latest meeting.

These improvements mattered because missing features and bugs could make the app frustrating to use. Addressing them would help us meet Robbie's expectations while making the experience smoother for both new users and those already using it.

### How we identified them

We as a team had a meeting with our client after D2, where we explained our progress and discussed feature plans. We revisited features that had been discussed earlier but were paused while we focused on other areas of the app. One of these features was the animations. During the client meeting, we also figured out other features to work on, such as the login options using Google/Apple or email, and more profile customization. These improvements were chosen because they allowed us to make the app more engaging, make a more convenient login process, and make a more meaningful experience for the users. These clients approved the features, and we have documentation of these features through meeting notes and GitHub issues.

---

## 2. What We Did

### Implementation overview

Animations were included to make the application more engaging for users. New animations include celebrations for completing quests and journeys, leaderboard rank up animation, quest creation card, adding friend heart, and welcome back screen. Improved signing in by adding third party sign-ins with Apple and Google to make signing in a smoother experience. Profile customization such as custom personal bio, pronouns, and private/public profiles. Purchased quests now automatically move from the shop to the user's main quest list, remain available after refreshing, and prevent duplicate purchases or charges.

The purposes of these changes were to make the application more engaging so users would like to come back.

For D2, our main goal was to fix bugs and clean up the codebase. After the maintenance of the application has been completed, we discussed with partner, Robbie, to see what he wants to include as new engaging features as that is one of the goals we established during our first meeting, which brought us to the changes we made for D3.

| Area | Pull requests |
|---|---|
| Animations | [#77](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/77), [#75](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/75), [#67](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/67), [#62](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/62), [#61](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/61) |
| Improved signing in options | [#95](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/95), [#79](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/79), [#76](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/76), [#64](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/64), [#63](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/63) |
| Profile customization | [#97](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/97), [#96](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/96), [#92](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/92), [#78](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/78) |
| Purchased quests | [#72](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/72) |

### Architecture and design changes

The D3 features were built as separate pieces on top of the existing working app, so the parts of the app that already worked were not changed at all. For example, the animations live in their own components, built using React Native's Animated API. Each animation only plays after the backend confirms the action worked. ([#61](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/61), [#67](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/67), [#75](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/75), [#62](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/62))

Google sign-in adds a new endpoint, `/api/auth/social-login/`, instead of changing the existing login. The backend checks the Google token and returns the same auth token as a normal login, so the rest of the app works unchanged. Keeping it separate means a problem with Google sign-in can't break password login. ([#64](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/64))

Buying a quest from the shop now uses a database transaction and a lock, so a repeated request can't charge the user twice. ([#72](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/72))

We also added a CI pipeline in GitHub Actions. ([#68](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/68))

### Integration challenges

Integration work this term was about fitting new code into an app that was already in use. A new piece could break an existing screen, or it could not be turned on without affecting a system we share.

Animations had to sit on the current screens and stay sharp on different phone sizes. We rebuilt them as SVGs, with a reduced-motion fallback. Tan's quest-completion celebration is a responsive SVG. ([#75](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/75))

Continuous deployment was blocked by the shared backend. A deployment on every merge would change the shared Heroku app, `thrive-testing`, for everyone using it. The old deploy workflows stayed off. Ivan added CI on the `ci/github-actions` branch so each pull request runs the frontend and backend tests, including migrations, without deploying.

Sign-in had the same limit. Google Sign-In needs a native module and OAuth client IDs. The module is missing in Expo Go, and iOS needs its own client ID. If that setup fails, the login screen crashes. We load the library in a try/catch and hide Continue with Google when it is unavailable, so username and password still work. ([#64](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/64)) Keeping Google on iPhone also required Continue with Apple, using the same account rules. ([#76](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/76))

---

## 3. Before vs. After

The biggest change this demo, at least visually, was a UI overhaul Ivan did, moving many features around and making the app look more modern and robust.

- **Sign in:** Thrive's sign in screen was lacking, only being able to sign in with only username and password, but now it's on par with most other apps with email and Google sign in, and a show password toggle was added.
- **Animations:** The app is more interactive now. Finishing a quest or journey previously only changed a stat/number; now it offers a rewarding animation, including rank up and welcome animations, respecting a user's motion settings.
- **Profiles:** Profiles prior had little customizability, but now bio and pronoun tags have been added with more planned. Due to more personal information being added to profiles, I decided to add a private mode which allows a user to hide levels, stats and achievements from non-friends, and later more.
- **Shop improvements:** Before, bought quests didn't appear in the quest lists, but now they appear right away and stay.
- **Undo:** This used to refresh and shuffle the whole quest list, but it now puts the quest back in the exact spot it used to be.
- **Reliability:** Reliability improved too. Before, no tests ran automatically, but now every pull request runs both test suites, a migration check, linting and Expo Doctor in GitHub Actions (paused after hitting the org's minute cap).
- **Tests:** Frontend tests grew from 125 to 290 and backend tests from 107 to 208, all passing except 3 skipped with documented reasons.
- **Bugs caught:** Expo testing also caught some bugs, such as saving a pronoun and bio change together silently erasing one, which a regression test now guards against.
- **Accessibility:** Accessibility labels and roles grew from 13 to over 110.

Robbie said the updated APK felt like "a real app."

---

## 4. Reflection

### What worked well and lessons learned

To split the work for D3, we split into three sub-teams and each owned a feature, and members within the subteam owning tasks across the stack. By working on feature branches, each sub-team was able to integrate its work into its own branch, allowing code reviews to catch bugs.

Some of the challenges we faced were related to the technical side & decision-making. On one hand, Google and Apple sign-in cannot run in Expo Go, so the login team spent significant time fixing native build issues. Moreover, since our CI only runs automated tests on PRs into the main branch, there were 13 broken tests that slipped into the login branch unnoticed.

Another important takeaway we had was the importance of having multiple safety nets when working with a large codebase. For instance, the login team's broken tests made their way onto the login branch since a pull request was approved without actually running the tests. On the contrary, the profile customization team ran their tests locally and confirmed the full suite passed before merging into main, despite the organization's Actions minutes running out. This taught our team to be more deliberate with our code reviews & run the full test suite locally before merging, rather than assuming the CI will catch bugs on each merge.

### Path to D4

For D4, we will make sure both frontend and backend tests pass locally before merging and test the app more thoroughly on APK builds to catch issues that may not appear during development. Our main focus will be fixing the bugs found during Robbie's demo, including the quest creation animation, missing quest images, friend request notifications, the Add Buddy button, and public quests not loading on profiles. We will also restore the "Why do this quest" section in quest creation and quest details, change the "Want more today" widget to show the next quest from another active journey instead of random quests, and add the friends-only profile privacy option. Other remaining profile work includes displaying badges and liked quests. Since we share the Heroku backend with another team, we will also take snapshots before making changes, notify the other team, and provide rollback instructions to avoid breaking their work.

---

## Non-Functional Requirements

Our team has made efforts to improve Thrive's accessibility, security, reliability, and maintainability.

- **Accessibility:** Added VoiceOver/TalkBack support to core quest components, including descriptive labels, accessibility roles, and control states ([#84](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/84)). We also implemented reduced-motion support for animations ([#75](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/75)).
- **Security:** Implemented authenticated push-token APIs with input validation and user ownership checks ([#12](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/12)). Improved sign-in security by avoiding password persistence ([#79](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/79)) and added backend-enforced profile privacy controls in our D3 feature branch ([#97](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/97)).
- **Reliability:** Added notification error handling, timeouts, automatic retries, and invalid-token deactivation ([#19](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/19)).
- **Testing:** Introduced automated frontend/backend testing, linting, and dependency monitoring through GitHub Actions CI ([#68](https://github.com/csc301-2026-f/24-Bellwoods-Capital/pull/68)).

**Future improvements:** Expand accessibility testing for dynamic text sizing, migrate authentication tokens from AsyncStorage to secure storage, and improve validation across older API endpoints.

---

## AI Use

### Team 1 (Marcus, Ivan, Tan)

**Marcus:** I used OpenAI Codex to assist with implementing the notifications frontend, including code generation and modification based on my instructions. Codex was used throughout the implementation process. I reviewed the code that was generated by Codex. It helped identify and solve certain bugs that came up; however, I would verify the solution to these bugs to make sure they have been solved. It also allowed me to spend more time working on the documentation as well as bringing in a better user experience.

**Ivan:** I used Claude Code to help build the leaderboard rank-up and Welcome Back animations, and the GitHub Actions CI pipeline. I also used it to write tests and draft PR descriptions. I set the scope of each task and reviewed every change. I tested the animations on the iOS simulator and the Android emulator, and ran the full test suite before opening each PR.

**Tan:** I used Codex and ChatGPT to build the quest celebration and journey celebration animations. I also used it for writing tests and made sure all test suites were passed before pushing the commit. During development I made sure to give Codex instructions such as to make sure to make the animations component based and make sure responsiveness were factored in. I defined the accessibility labels I needed and wanted and which files I would like the changes to be in, and gave Codex the aforementioned information to make the app be more accessible. All changes were reviewed before opening a PR.

### Team 2 (Hayato, Saithan, William)

**Saithan:** I used Claude Code to build the Google sign-in feature, including the backend token verification in `google_auth.py` and the button component, while also writing the backend/frontend tests for it. I also used it to help review PR #79 and fix 13 frontend tests that were broken, which caused the CI tests on GitHub to initially fail. Despite this, I decided the scope of each of my tasks & major design decisions, such as deferring age/sex for Google users to D4, and reviewed every change myself to see that it works on the iOS and Android simulator.

**Hayato:** I used Cursor to build Continue with Apple, including the backend identity-token check in `apple_auth.py` and the Apple sign-in button, and to write the backend and frontend tests for it. I set the scope and the main design decisions, such as using the same account rules as Google sign-in so a disabled account stays disabled, and showing Apple's own button only on iOS builds that include the native module. In Expo Go, a browser, and the Android emulator the button uses a development token that the backend accepts only while DEBUG is on, so the login screen can still be tried there. I reviewed every change and ran the Apple sign-in test suites before committing.

**William:** I used OpenAI Codex to help me understand the existing React and JavaScript code behind the sign-in and sign-up flow before making changes. After understanding the existing implementation, I wrote the code myself and used Codex to help generate tests, debug my code, and work through issues raised in code review. I reviewed all suggestions and manually tested the final implementation myself.

### Team 3 (Fred, Ryan)

**Ryan:** I leveraged Claude Code (Anthropic) to assist in implementing the refined Undo feature, user bio fields, pronoun tags, and privacy toggles, as well as resolving an issue where updating bio and pronoun entries concurrently overwrote data. I configured the tool to output suggestions directly in conversation rather than modifying code files, ensuring I evaluated, integrated, and committed all modifications manually. It provided technical context on Django and React Native architecture, presented structural approaches for evaluation, generated test coverage across the stack, and assisted with pull request documentation. I manually verified all functionality using Expo Go against a local containerized backend, uncovering the concurrent update edge case in the process, and executed the entire automated test suite prior to merging each feature.

**Fred:** I used Codex to help fix the quest-purchasing flow so purchased quests appear in the main Quests tab and disappear from the shop. It explained the relevant Django and React Native code, implemented changes to refresh quest lists and coin balances, and added protections against duplicate charges and overlapping quest IDs. It also generated frontend and backend tests and helped create the corresponding issue and PR. I reviewed the changes, requested revisions, and manually tested the purchasing flow in the iOS simulator using Expo Go against a local backend with seeded quests.
