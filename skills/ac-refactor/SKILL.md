---
name: ac-refactor
description: Change structure while preserving existing behavior and compatibility.
metadata:
  category: engineering
  version: "1.0.0"
---
# refactor

Characterize the public behavior before editing. Locate callers, external consumers and state transitions. Identify one boundary where moving a responsibility reduces coupling or removes duplication.

Make a reversible change behind the current contract. Migrate callers in small groups and compare behavior after each group. Preserve compatibility until supported consumers have moved. Search for dynamic references before removing old paths.

Run characterization tests and relevant type checks. Report the simplified boundary, remaining callers and any behavior differences. Separate feature requests from equivalence work.
