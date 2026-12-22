---
name: lease-recovery
description: Decide whether a queue worker may recover an expired job lease.
---

# Lease recovery

In this synthetic queue, a lease has a job ID, an owner, a generation number,
and an expiry time measured by the database clock. A worker may claim a job
only through an atomic update that checks the current generation and expiry.
The update increments the generation. A worker must present that generation
when it records completion. An old worker cannot complete a newer lease.

Expiry alone does not prove the previous worker stopped or that its external
side effect did not happen. Before retrying an irreversible operation, check
the durable operation record or reconcile with the downstream service. If the
outcome is unknown, route the job to review. The example assumes the store
supports atomic conditional updates and a consistent clock.
