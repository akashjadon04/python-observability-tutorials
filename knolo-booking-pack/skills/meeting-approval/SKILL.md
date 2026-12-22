---
name: meeting-approval
description: Meeting approval decisions for a synthetic scheduling workflow.
---

# Meeting approval

A meeting approval is a decision by the calendar owner about one specific
request, including its time, duration and participants. Record the request
revision with the approval. Changing any of those fields invalidates the
approval and requires a new decision.

Before creating an event, check that approval is current and recheck the
calendar for conflicts. A free slot observed earlier is not a reservation.
Use a stable request identifier when the calendar supports idempotency. Do
not send a confirmation or meeting link until the event and its link are
confirmed. A rejected request must not create an event.
