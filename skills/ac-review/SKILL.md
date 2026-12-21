---
name: ac-review
description: Review a diff against acceptance criteria and engineering quality independently.
metadata:
  category: engineering
  version: "1.0.0"
---
# review

Identify the exact base and head, including any uncommitted changes. Inspect the requested scope first. For each acceptance criterion locate behavior and a test that can fail for the intended reason.

In a second pass examine changed trust boundaries, error handling, state ownership, concurrency and compatibility. Reproduce suspected defects where permitted. Challenge feedback by checking the relevant path before accepting it.

Use references/independent-review.md for required independent checks. Report findings in severity order with file, location, scenario, impact and minimal correction. Identify coverage gaps even when no defects are found. Keep review-only work read-only.
