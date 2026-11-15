# Inherit the current release's runtime, dependencies, and startup unchanged.
FROM registry.heroku.com/thrive-testing/web@sha256:cae5fe2b9e70dde9ce846a0dd9eda7bc912f43e53ac3ca9c08880ee444334194 AS verified
COPY deployment/message-notification/patch.py /tmp/message-notification-patch.py
RUN python /tmp/message-notification-patch.py

FROM registry.heroku.com/thrive-testing/web@sha256:cae5fe2b9e70dde9ce846a0dd9eda7bc912f43e53ac3ca9c08880ee444334194
# Ship only the patched handler file; exclude local config, tests, and other changes.
COPY --from=verified /app/inbox/views.py /app/inbox/views.py
