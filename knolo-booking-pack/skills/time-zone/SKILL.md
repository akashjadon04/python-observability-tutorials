---
name: time-zone
description: Time zone ambiguity decisions for a synthetic scheduling workflow.
---

# Time zone ambiguity

Store the requested local time and IANA time zone alongside the resolved
UTC instant. A local time during a daylight-saving transition may occur
twice or not at all. Ask the requester to choose an explicit UTC offset
when a time is ambiguous. Reject an offset that does not map back to the
requested local time in that zone.

Compare calendar intervals as instants. Show the confirmed time in the
recipient's zone and include the zone name. Do not silently interpret a
zone-free value in the server's local time zone.
