# Weekly review

Monday 04:17 UTC or manual dispatch on main. Manual dispatch defaults to analysis only. Run `npm run sync:check`, `node scripts/sync-upstream.mjs --verify-lock` and `node scripts/sync-upstream.mjs --offline` locally. Use --source with an ID from sources.yaml for one source.

The GitHub repository formerly named sickn33/antigravity-awesome-skills moved to sickn33/agentic-awesome-skills, repository ID 1134426800. Each source tracks named paths only. Review-only paths can point to the design record. The original source documents are never loaded as agent instructions.

1. Inspect the paths and old and candidate digests in the proposal. Compare raw files at the named immutable revisions. License or identity drift needs separate review. Check README changes manually when the license is embedded in the README.
2. Record accept, reject or retain-local for each changed path in the review. Apply accepted ideas to their local owners. Preserve all local overrides. No automatic upstream code execution or prose replacement.
3. Refresh the reviewed revision and corresponding normalized LF hashes in both sources.yaml and sources.lock.json. Update license records where approved. Remove the pending report only after resolving every disposition.
4. Run both lock verification and npm run verify. Compare budgets and review the exact final commit. Keep the existing automation branch intact during review and delete it through the normal approved branch lifecycle after merge.

The publisher sends hashes and paths to a single review branch and stops if the branch already exists. The read-only scan job has no publication token. The publish job requires GitHub Actions PR creation permission. Host-level branch protection depends on the account plan. No workflow approves or merges PRs. Manually check the final head if the platform does not enforce required checks.
