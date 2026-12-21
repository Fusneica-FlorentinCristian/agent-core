---
name: ac-decompose
description: Split a PRD, roadmap or large specification into independently verifiable deliverables.
metadata:
  category: engineering
  version: "1.0.0"
---
# decompose

Extract user-visible acceptance conditions. Start with one thin path crossing the real interfaces. Add slices for the next observable outcomes. Give every slice prerequisites, one owner, exclusions, a failing example and a verification command.

Draw dependency edges only when an earlier contract is required. Check for cycles and shared write targets before recommending parallel execution. Each intermediate state must work or be safely gated.

Use references/vertical-slices.md for the ticket format. Return a local proposal unless tracker publication has been authorized.
