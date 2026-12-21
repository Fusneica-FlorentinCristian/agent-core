---
name: ac-finish
description: Prepare a verified branch, release handoff or safe pause with restart instructions.
metadata:
  category: engineering
  version: "1.0.0"
---
# finish

Compare current head and working changes against the last tested and reviewed state. Check outstanding findings and required checks on this revision. Preserve running checks and distinguish known optional failures from new regressions.

Report what changed, verification commands, pending approvals and delivery state. When pausing, include the branch, revision, unresolved decisions and first safe resume command.

Publish, merge, deploy or remove a worktree only within the specific authority granted for that action. Read back the resulting remote revision and distinguish a successful merge from a deployment.
