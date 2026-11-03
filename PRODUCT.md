# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Young people, mainly full- and part-time students, who want to feel happier through healthier habits but keep slipping into bad ones such as poor sleep and doom scrolling. Those habits feel too entrenched to change, and generic tools (habit trackers, phone reminders, notes, a sticky note on the wall) fail them: they start strong on a burst of motivation, take on too much, miss a day, feel guilty and quit.

Persona from the team's planning (D1): Bob, a third-year Computer Science student taking five courses, whose sleep schedule and doom scrolling slid after one bad day and who can't find a system that helps him change.

Typical use: a quest notification arrives in the morning; the user is busy, comes back in the evening, does the quest, rates how it went, sees their journey progress, and their buddy is nudged to encourage them.

## Product Purpose

Thrive: Happy Habits gives people one short daily exercise from positive psychology ("quests", e.g. writing three good things, calling a friend, paying for a stranger's coffee) to make them a little happier and move them toward a personal goal. It exists because these exercises measurably help, but people stop after a few days when nothing concrete pulls them forward and nobody checks in.

Success means users keep coming back through the crucial first weeks and build a foundation of small habits they can grow into bigger goals.

## Positioning

Evidence-based happiness exercises packaged as small daily quests, grouped into themed journeys, tied to the user's own goals, and kept going by a peer accountability buddy. Ratings after each quest feed back into what the user is shown, and completion and rating data let the psychologists and researchers who contribute exercises see how well they work. Generic habit trackers track whatever the user brings; Thrive supplies the exercises and the social follow-through.

## Operating Context

- A personal phone app used in short sessions: a reminder or quest notification, a few minutes on the quest, a quick rating.
- Streak reminders are sent only when a streak would end that night, in the phone's time zone.
- Buddies chat, share quests, compare streaks on a leaderboard and cheer each other on.
- Partner: Robbie at Bellwoods Strategic Capital; Thrive is a passion project built by successive CSC301 teams. Two student teams work on the same app this term.

## Capabilities and Constraints

- Ships on iOS (already on the App Store) and Android (Google Play in progress) from one Expo / React Native codebase (Expo SDK 52), with a Django REST backend.
- One shared custom Thrive design on both platforms; each OS supplies only system pieces such as alerts, pickers, the back gesture and accessibility settings. The design does not switch to each platform's own visual language. (Recorded as `adaptive` so native guidance for both OSes applies.)
- Core features: daily quests and journeys, quest detail and response types, check-in ratings after a quest, XP, levels, coins and unlocking quests, streaks and streak reminders, achievements, history and redoing recent quests, favourites, creating quests, hiding and restoring quests, filtering by journey, time, difficulty and recently completed, AI-picked quests ("For you"), buddies with chat, quest sharing and a leaderboard, and push notifications.
- Terminology: quest, journey, buddy, streak, XP, level, coins, unlock, hidden quests.
- The deployed backend (Heroku `thrive-testing`) is shared with the live App Store app and runs newer code than this repository; backend changes deploy only from `main`.
- Known gaps: saving interests during onboarding does not persist on the backend; "remind me later", the Today buddies strip and invite links are not built.

## Evidence on Hand

- Real quest and journey content served by the backend (journeys include Gratitude, Kindness, Empathy, Sleep, Productivity, Relationships and Romantic Relationships, and a Welcome journey).
- Flat illustrations for each quest category in `frontend/ui/Illustration.js`.
- Planning and research framing in `deliverables/D1/Planning.md`; partner and team details in `README.md` and `deliverables/team/`.
- No user testimonials, usage metrics, research results, ratings or press exist. Do not invent them.

## Product Principles

- Start small: one short quest a day, with easy quests leading to harder ones.
- Keep people going through the first weeks; a missed day should lead back in, not to guilt and quitting.
- Accountability comes from real people: buddies, sharing and encouragement.
- Exercises are grounded in positive psychology, and their effect is measured, never overstated.
- Tie quests to the user's own goals rather than to "being happier" in the abstract.

## Accessibility & Inclusion

- Text contrast meets WCAG AA.
- Every animation respects the phone's Reduce Motion setting.
