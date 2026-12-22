---
name: source-revision
description: Source revision selection for a retrieval assistant.
---

# Source revision

A source revision identifies a specific version of a document. Preserve the
stable document ID, revision ID, publication time and effective interval when
indexing. A later publication can describe an earlier effective period.

For a question about a date, select only revisions effective at that date.
For a question about what was known at a date, also exclude revisions published
after that date. If intervals overlap, apply the declared source precedence.
Never silently replace a cited revision with the newest document.
