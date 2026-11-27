# Message notification routing: historical release v165

The payload-only message notification fix was deployed to `thrive-testing` as
Heroku release v165 with user approval. The user subsequently confirmed that
tapping a new message notification opened the chat on a device.

That release added `type: "chat_message"` and the conversation UUID to four
message/quest push senders. It did not include the subsequent PR #113 membership,
focus-cancellation, or polling-recovery fixes. Those follow-ups require a separate
deployment and device verification; this note does not establish their live status.

The v165 candidate passed 49 backend chat/notification tests. Post-release checks
confirmed the deployed handler matched the tested candidate, Django system checks
passed, the web process was up, and the homepage returned HTTP 200.

The old pinned Dockerfile and patch script were removed because rebuilding that
historical image would discard newer backend changes. Future releases must use
the reviewed current backend and record the then-current release for rollback.
This document is a historical record, not a runnable deployment recipe.
