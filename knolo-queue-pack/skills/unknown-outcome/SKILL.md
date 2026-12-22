---
name: unknown-outcome
description: Handle a lost acknowledgement after a queue worker sends a request.
---

# Unknown outcome

In this synthetic workflow a worker sends an external request and loses the
response before recording completion. A timeout is not proof of failure.
Look up the operation ID in a durable downstream status endpoint if available.
If success is confirmed, record the outcome without sending again. If failure
is confirmed and the operation is safe to repeat, retry under the same ID.
If neither is known, stop automatic retries and request operator review.

This rule assumes the downstream status is authoritative for that operation.
If the downstream service provides no status lookup or idempotency guarantee,
the workflow cannot promise exactly-once external effects.
