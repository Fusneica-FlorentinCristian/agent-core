---
name: ac-investigate
description: Diagnose failures, flaky tests or unexpected behavior using reproducible evidence.
metadata:
  category: engineering
  version: "1.0.0"
---
# investigate

Capture expected versus observed behavior, revision, inputs and environment. Reduce the case while preserving the symptom. For intermittence record attempts and failures with a stable seed where available.

Trace one bad value from its first observable divergence back to its producer. Compare the nearest working path. State competing causes and the observation that would eliminate each. Run the smallest permitted discriminating check, changing one variable at a time.

For a live symptom see references/runtime-forensics.md. For an existing profile see references/trace-forensics.md.

Report the reproduction, causal observation and remaining alternatives. Stop for diagnosis-only requests. When repair is in scope, carry the reproducer into TDD and rerun it against the fix.
