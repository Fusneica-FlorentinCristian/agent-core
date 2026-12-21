---
name: ac-tdd
description: Implement new behavior or a regression fix in observable vertical slices.
metadata:
  category: engineering
  version: "1.0.0"
---
# tdd

Name one externally observable result and the narrowest stable interface through which to test it. Use a real collaborator when practical. Substitute only at costly or nondeterministic boundaries.

1. Red. Run one new test against the unchanged behavior. Check the failure message for the intended missing result. Resolve setup errors separately.
2. Green. Make the smallest production change that satisfies this case. Run that same test and neighboring tests.
3. Refactor. Simplify the implementation while keeping the suite green. Avoid assertions on private calls unless the interaction is the public contract.
4. Repeat for the next acceptance case, including a meaningful negative case.

If the seam is unavailable, explain the limitation and capture an executable reproduction or a before/after observation. Report which red and green results actually ran.
