---
name: retry-schedule
description: Bound retries for a transient queue failure without duplicating work.
---

# Retry schedule

For a confirmed transient failure in this synthetic queue, schedule a retry
with capped exponential backoff and jitter. Persist the attempt number and next
eligible time. Stop at the configured attempt limit and move the job to a
review queue. Permanent validation failures go straight to review.

The retry schedule does not settle an unknown external outcome. Reconcile
that outcome before retrying. A retried operation keeps its operation ID and
request digest. Use a random bounded jitter value in production and a fixed
value in tests so the scheduling decisions can be reproduced.
