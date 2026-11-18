Deployed to thrive-testing as release v165 with user authorization.

PR review follow-up (not part of the v165 deployment): message reads now require
current chat membership, and notification-opened chats confirm access before
loading messages. Focus-scoped checks discard delayed responses after leaving a
chat. The tests in frontend/tests/ChatNotificationAccess.test.js and
backend/inbox/test_message_read_access.py cover these cases. The deployment recipe
below records the original payload-only release; it does NOT ship these later
access-control changes and must not be reused as a deployment of the full PR.

Only inbox/views.py changed from v164: the four message/quest push calls now
include data={"type": "chat_message", "chat_id": str(chat.chat_id)}.
The patch script verifies the full AST contains no other behavioral changes.
Runtime, dependencies, startup, settings, and migrations inherit v164 unchanged.
No environment files or credentials are copied into the image.

Base manifest: cae5fe2b9e70dde9ce846a0dd9eda7bc912f43e53ac3ca9c08880ee444334194
Released manifest: 84106cedddbbcefe06ea1d6e9ab670c56627137032d7271ea11a6717168f1d0f
Image config: 6a60c49665235e194cf063291d320b4b28f9808b09d9c58a8d30bc6b9c43975e
Deployed inbox/views.py SHA-256 matches tested candidate:
c27244a6e53e7b2130a88ef429c07bd29bda208295d1007701caf706c0378a6e

Verification:
- Exact candidate passed all 49 inbox/notifications tests with the new payload
  tests mounted read-only and a unique local temporary PostgreSQL test database.
- Heroku migration plan showed no pending operations before deployment.
- After release: Django system check passed; web.1 up; homepage HTTP 200,
  body length 28, matching the pre-release response length.
- Real-device push/tap verification remains to be done using a NEW message and
  the updated frontend. Existing notifications do not gain routing metadata.

Rollback if needed:

    heroku rollback v164 --app thrive-testing

Rollback restores release code/config, not database data. This deployment adds
no migrations. Do not rerun deployment without checking the current release;
this Dockerfile is intentionally pinned to v164.

Build from repository root:

    docker build --platform linux/amd64 --provenance=false --sbom=false --network none -f deployment/message-notification/Dockerfile -t thrive-message-notification:candidate .

The release used the cached build with Docker manifest media types:

    docker buildx build --platform linux/amd64 --provenance=false --sbom=false --network none -f deployment/message-notification/Dockerfile --output type=image,name=registry.heroku.com/thrive-testing/web,push=true,oci-mediatypes=false .
    heroku container:release web --app thrive-testing
