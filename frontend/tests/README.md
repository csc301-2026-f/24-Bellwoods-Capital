# Push token registration tests (Issue #5)

From `frontend`, run:

```powershell
npm test -- --runTestsByPath tests/PushTokenApi.test.js tests/PushTokenPermissions.test.js tests/PushTokenRestoration.test.js --runInBand --watch=false
```

- `PushTokenApi.test.js` imports the real API helpers and mocks HTTP. It checks authenticated payloads, success/error responses, empty 204 responses, timeouts, cancellation, and cleanup retry limits.
- `PushTokenPermissions.test.js` mocks the native notification APIs. It checks permission denial, slow permission decisions, Expo network timeouts, and native-token conversion inputs.
- `PushTokenRestoration.test.js` mounts the real provider with React's concurrent test renderer. It checks batched state restoration, login/logout races, background cleanup, token rotation, retries, persistent recovery, and account isolation.

These tests are discovered by Jest and do not need a phone, Docker, credentials, or external network access. They replace the manual `pushTokenLifecycle.check.cjs` harness.

The repository's frontend CI workflow is currently commented out; these changes do not enable it. The command above can be used in CI when that workflow is enabled.

Physical-device verification of a real Expo token through login, restoration, account switching, and logout remains necessary. Passing these focused tests does not establish that unrelated frontend test suites pass.
