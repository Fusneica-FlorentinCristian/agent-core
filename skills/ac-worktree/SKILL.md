---
name: ac-worktree
description: Isolate concurrent development and protect existing edits during setup or cleanup.
metadata:
  category: engineering
  version: "1.0.0"
---
# worktree

Inspect git status --short --branch, git worktree list --porcelain and the intended base revision. Record unrelated edits and existing branches. Prefer a new sibling path and a unique branch. Never reset, stash or absorb existing changes.

When authorized, use git worktree add -b <new-branch> <unused-path> <base-sha>. Confirm the absolute root, branch, revision and clean status inside the new tree. Run the relevant baseline before implementation.

Before cleanup verify ownership, clean tracked and untracked state, and merged ancestry. Use git worktree remove only for an authorized owned tree. Preserve questionable paths and report them.
