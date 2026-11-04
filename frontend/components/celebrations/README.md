# Reusing celebration visuals

These components do not submit quests, check progress, or navigate between screens.

- `BalloonIcon`: one SVG balloon; accepts `size` (width) and `color`. Its height is `size * 1.5`.
- `FloatingBalloons`: accepts a shared animated `progress` value from 0 to 1, measured `width`/`height`, balloon `size`, and optional `colors`. The colors array also controls the number of balloons.
- `StaticBalloons`: a nonmoving group for reduced motion; accepts `size` and optional `colors`.
- `Confetti`: accepts the same animated `progress` and measured bounds. Particle positions remain stable across layout updates.
- `useCelebrationMotion`: returns `null` while reading the accessibility setting, then a boolean that follows live changes.

The groups and confetti hide decorative content from screen readers and let touches pass through. Their parent supplies an accessible milestone label and owns the animation, dismissal timer, and cleanup. Use measured bounds to select a size that leaves room for balloon strings and sideways movement.

`JourneyCompletionCelebration` shows how to compose these pieces with one timeline, a dismissal fade, responsive sizing, and reduced motion. `useJourneyCelebration` separately consumes the confirmed completion event on the XP route so revisiting the screen cannot replay it.

Run the focused frontend checks from `frontend`:

```sh
npm test -- --runInBand --watchman=false tests/JourneyCompletionApi.test.js tests/JourneyCompletionFlow.test.js tests/JourneyCompletionCelebration.test.js
```

Backend confirmation checks live in `progress.test_journey_completion` and cover both built-in and submitted journeys.
