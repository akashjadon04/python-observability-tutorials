---
name: event-recovery
description: Calendar event recovery decisions for a synthetic scheduling workflow.
---

# Calendar event recovery

A timeout during event creation leaves the outcome unknown. Look up the
event using the stable request identifier before attempting another
creation. If a matching event exists, verify its time and participants,
then record the provider event ID and conference link when available.

If lookup fails or returns an ambiguous result, route to review. Retry
creation only when the provider can establish that no event exists and
the request remains approved and available. Send the confirmation after
the durable event record exists, with a separate delivery marker to avoid
duplicate mail after a restart.
