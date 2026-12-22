---
name: duplicate-delivery
description: Distinguish duplicate queue deliveries from conflicting requests.
---

# Duplicate delivery

For this synthetic queue, each logical operation has a stable operation ID and
a digest of its canonical request. The same ID and digest means a repeated
delivery. Return the stored outcome when it is complete, or wait for the
current owner when it is still running. Do not repeat the side effect.

The same ID with a different digest is a conflict. Preserve both references
for review and reject the new request. A new ID is a new operation even if its
payload matches an earlier one. Digest comparison assumes a fixed canonical
encoding and an appropriately collision-resistant digest.
