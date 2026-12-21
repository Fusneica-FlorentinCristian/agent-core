---
name: ac-verify
description: Establish fresh evidence for a correctness, completion or release-readiness claim.
metadata:
  category: engineering
  version: "1.0.0"
---
# verify

Map each requested outcome to an observable check. Record the revision and relevant working changes. Inspect the project's test commands before running them. Use synthetic data for side effects.

Run the most discriminating check first. Include the failing input, a working control and an adjacent regression case. For user-facing changes, exercise the actual interface where authorized. Inspect exit status, skipped tests and the specific assertions reached.

Invalidate evidence after relevant edits. Distinguish local checks, CI, independent review, deployment and live acceptance. Report failures with reproduction steps and state which claims remain unsupported. Use references/evidence.md when handing off.
