# Team 24 – 24-Bellwoods-Capital

## Iteration 02 – Review & Retrospect

- **When:** October 29, 2026 @ 3 p.m.
- **Where:** Zoom meeting (with all 8 team members + Robbie)

---

## Process – Reflection

### Q1. What worked well

**Splitting into three sub-teams, each owning one feature (notifications, hiding, filtering)**
- Small groups made it easy to know what each teammate was working on, as it avoids duplicated work and creates less confusion.
- There was always a teammate available to help and to review your pull requests.
- Each sub-team worked mostly in its own files, so there were few merge conflicts between sub-teams when features were merged into `main`.

**Creating small PRs into a feature branch, then into `main` when the feature was finished**
- Unfinished code stayed on the sub-team's branch, so `main`, which the whole team runs and demos from, was never broken.
- It was easier to trace where a bug came from and undo a change, because each feature's changes were grouped on one branch.
- Each sub-team could write tests for its own feature without waiting on unrelated work from the other sub-teams.

**Writing tests alongside each feature**
- Each sub-team wrote tests for its own feature as it built it, which covered edge cases and invalid data, along with its intended normal use.
- Bugs were caught before the code was merged, instead of showing up later in the app or during the demo.
- All three features share one codebase, so running the tests after a merge showed whether one feature broke another.

### Q2. What did not work well

**Waiting several days for our partner to share the updated repo**
- We had planned on starting our implementations on Friday, Oct. 9, but discovered that our repo was outdated and didn't match the app's published version; we had to wait until Tuesday, Oct. 13 to get the updated repo from Robbie.
- During that time, sub-teams could only plan and read old code, not implement their features.
- This pushed coding later than planned and left less time near the deadline for merging, testing, and fixing bugs.

**Notifications were blocked by a Firebase setup mismatch that needed partner approval**
- To send push notifications on Android, the app has to be connected to Firebase through a JSON config file.
- The ID in that config file didn't match the app's settings, so Android notifications wouldn't work until it was fixed.
- Fixing it meant changing the partner's Firebase setup, so the notifications team had to go back and forth with Robbie until he approved the change.
- This slowed the notifications feature, because the team couldn't fully test sending notifications until it was approved.

### Q3(a). Planned changes

- **Identify potential issues earlier:** Our previous discussions focused mainly on how to implement features and divide tasks, so some technical issues were only discovered later, leaving less time to resolve them with our partner. For the next deliverable, we will discuss potential technical challenges and dependencies before implementation begins. This will help us identify issues earlier and reduce delays.
- **Make minor adjustments to team assignments when needed:** We plan to keep our current structure of eight members divided into three sub-teams, as it has worked well and supported effective collaboration. However, we may adjust individual team assignments if members want to gain experience with specific features. In general, we will keep the existing teams and assign the next features or fixes based on each team's capacity and capabilities.

### Q3(b). Integration & Next steps

- We divided eight members (Marcus, Saithan, Tan, Hayato, Ryan, Ivan, Fred, and William) into three sub-teams responsible for notifications, hiding quests, and filtering and searching quests.
- Each sub-team developed and tested its feature on a separate branch, with code reviews required before changes were merged into its branch. Once all features were ready, we merged the three sub-team branches into the `main` branch one at a time, resolving merge conflicts and checking the final product.

---

## Product – Review

### Q4. How was your product demo?

- **Preparation and Demo:** Before the demo, each sub-team had a working version of its feature, although the three features had not yet been merged into one branch. We rehearsed the presentation order and discussed how each team would demonstrate its progress. During the meeting, each sub-team demonstrated its feature using the working app.
- **Partner Response:** Our partner accepted all three features: notifications, hiding quests, and filtering and searching quests. No major changes were requested for these features. Instead, we discussed potential work for the next deliverable, including preparing the app for release on the Google Play Store and adding animations to existing features, such as the login experience.
- **Learnings:** The demo went well, and we received positive feedback on our feature designs and implementations. We also gained practical experience in mobile app development by resolving challenges with Firebase configuration and integrating separate code changes into a working app. This improved our understanding of how code, configuration, and technical components work together, helping us prepare more effectively for the next deliverable.
