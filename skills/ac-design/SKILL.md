---
name: ac-design
description: Resolve architecture, API contracts, migrations or consequential ambiguity before committing to a design.
metadata:
  category: engineering
  version: "1.0.0"
---
# design

Trace a concrete request through current interfaces, data ownership and failure paths. Identify what must remain compatible. State the decision that changes the implementation and compare the smallest viable change with one plausible alternative using the same acceptance criteria.

Look for a narrow interface that hides volatile implementation details. Define inputs, state transitions, invariants, error behavior and a rollback path. For migrations identify overlapping versions and who can write during transition.

Ask only about unresolved choices with a material consequence. Use references/decision-record.md when a durable record is requested. In plan mode return the design and tests without making changes.
