---
name: calendar-conflict
description: Calendar conflict decisions for a synthetic scheduling workflow.
---

# Calendar conflict

Check current availability immediately before creating a calendar event.
Treat the interval as half-open: a meeting ending at 11:00 does not overlap
one starting at 11:00. Include any configured preparation or recovery
buffers in the interval check.

A free/busy response alone cannot prevent concurrent bookings. Use a
reservation or provider-supported conditional creation where available.
If the provider reports a conflict, do not silently move an approved
meeting. Offer new times and obtain approval for the changed request.
