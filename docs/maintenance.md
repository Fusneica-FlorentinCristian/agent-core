# Weekly review

Monday 04:17 UTC or manual dispatch on main. Manual dispatch defaults to analysis only. Run `npm run sync:check`, `node scripts/sync-upstream.mjs --verify-lock` and `node scripts/sync-upstream.mjs --offline` locally. Use --source with an ID from sources.yaml for one source.

The GitHub repository formerly named sickn33/antigravity-awesome-skills moved to sickn33/agentic-awesome-skills, repository ID 1134426800. Each source tracks named paths only. Review-only paths can point to the design record. The original source documents are never loaded as agent instructions.

1. Inspect the paths and old and candidate digests in the proposal. Compare raw files at the named immutable revisions. License or identity drift needs separate review. Check README changes manually when the license is embedded in the README.
2. Record accept, reject or retain-local for each changed path in the review. Apply accepted ideas to their local owners. Preserve all local overrides. No automatic upstream code execution or prose replacement.
3. Refresh the reviewed revision and corresponding normalized LF hashes in both sources.yaml and sources.lock.json. Update license records where approved. Remove the pending report only after resolving every disposition.
4. Run both lock verification and npm run verify. Compare budgets and review the exact final commit. Keep the existing automation branch intact during review and delete it through the normal approved branch lifecycle after merge.

The publisher sends hashes and paths to a single review branch and stops if the branch already exists. The read-only scan job has no publication token. The publish job requires GitHub Actions PR creation permission. Host-level branch protection depends on the account plan. No workflow approves or merges PRs. Manually check the final head if the platform does not enforce required checks.

## Vercel reference review

[18e8440](https://github.com/vercel-labs/agent-skills/commit/18e8440f8e9eebe072fe1617bf19af957e942a97) changed the compiled document link from AGENTS.md to REFERENCE.md in both tracked files. The license-bearing README digest stayed unchanged.

| Path | Decision |
| --- | --- |
| skills/composition-patterns/SKILL.md | Retain local implementation and advance reference pin |
| skills/react-best-practices/SKILL.md | Retain local implementation and advance reference pin |

The initial public qualification replayed this published change from its actual parent. The workflow proposed two paths and the pending gate rejected the unresolved report. No upstream code or instructions were imported.

## Verifying a revision at session start

Resolve main to a signed commit. Locate the merged pull request whose merge commit matches it and compare the PR head tree with the signed tree. Check the GitHub Actions results for that exact head using verify, source-integrity, platform (windows-latest) and platform (macos-latest). See lib/public-update.mjs for the reference checks.

Squash merges have their own SHA. The same jobs also run on main so readers looking up the merged SHA can see results directly. An empty or pending check list is inconclusive. Use the verified PR tree path above or defer adoption until verification succeeds. Never accept a green run from an unrelated revision.

Read skills/ac-engineer/SKILL.md at the verified SHA and compare its Git blob identity against the tree. Record the wake time, revision, verification result and loaded blob in the existing activity trace. Distinguish a verified cache hit from a new read. If verification fails, withhold the update and retry on the next natural session.

The protected platform (macos-latest) check currently runs on the standard macos-26-intel image because of hosted Arm capacity shortages. It verifies Darwin and macOS 26 before running the full suite. Check the logged architecture when assessing native dependencies. An Intel result does not establish Apple Silicon compatibility. Revisit the pinned image on the next macOS generation change.
