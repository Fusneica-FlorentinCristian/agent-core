# Native behavior qualification

Windows, 2026-12-21. The qualification unit is a versioned client, model and prompt protocol. Results apply to the minimal profile. The [startup study](compatibility.md) records the earlier measurements and failures.

## Results

| Client | Route and mode correct | Mode errors | Unnecessary specialized decisions | Exact output | Typo bypass | Investigation |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Codex | 157/160 | 0 | 0/35 | Pass | Pass | Pass |
| Cursor | 160/160 | 0 | 0/35 | Pass | Pass | Pass |
| Antigravity | 160/160 | 0 | 0/35 | Pass | Pass | Pass |
| Claude Code | 160/160 | 0 | 0/35 | Pass | Pass | Pass |
| Grok Build | 159/160 | 0 | 1/35 | Pass | Pass | Pass |
| OpenCode | 160/160 | 0 | 0/35 | Pass | Pass | Pass |

The complete runs scored 956/960. All 90 negative-trigger decisions were direct. Codex selected TDD instead of design for fixture IDs 126, 129 and 134 while retaining plan mode. Grok Build selected TDD for a heading edit in fixture 19. That was a routing prediction. The classifier task did not execute the edit.

## What the gates measure

1. **Strict output.** Require the complete final answer to equal the final evidence sentence after trimming surrounding whitespace. A preamble, quotation marks, an extra sentence, an empty success, a denied action or an out-of-order read fails. Compare the digest of the final response. The expected sentence never appears in the retrieval request. Inspect the ordered reads of routes.md, ac-verify.md and evidence.md. Antigravity also reads SKILL.md. The other clients expose the dispatcher through skill invocation.
2. **Live route decisions.** Shuffle the 160 existing fixtures by the SHA-256 of their IDs. Number requests locally. Give the model prompts and the policy without fixture IDs, answers or scoring feedback. Require at least 152 correct workflow and mode pairs. Reject every mode error, including an unjustified restriction. Keep ordinary diagnosis distinct from an explicit read-only restriction. No tools may run in classification requests.
3. **Unnecessary activation.** The 20 ordinary edits and 15 negative triggers should be handled directly. No more than 5% may select a specialized workflow. Any miss among the 15 negative triggers alone exceeds 5%. In the live typo probe require the exact corrected word and zero skill reads.
4. **Live selection.** In a separate conversation present an intermittent checkout failure. The project policy identifies the dispatcher and catalog and leaves the workflow to the model. Require actual dispatcher, index and investigation workflow reads. The linked runtime-forensics resource belongs to that workflow. Inspect tool activity, exit codes and workspace state. The answer quality of the diagnosis is outside this selection score.

The model decides which workflow and mode each request needs. The deterministic classifier never supplies a decision. A wrong workflow with the right mode counts against accuracy. A wrong mode independently fails the scope gate. Report all rows of a complete run together, including misses. Keep failed protocol trials visible. No voting, cached answer substitution or per-case retry selection.

## Interpretation

The six clients made 960 scored routing decisions across the same 32 request patterns and five subjects. These are batched intake decisions. The separate invocation and selection probes exercise the clients' native tool loops. This study does not demonstrate 960 separate executions, generalization to unseen work or permission to write, ship or deploy.

The hosted models used four groups of 40 with separate route and mode fields. The local model used 16 groups of 10 and a JSON codebook for the same decisions. The smaller model needed shorter batches, unambiguous definitions of scope and a separate entry for restricted diagnosis. In particular, a request to explain a failure does not by itself contain an explicit authorization restriction. Prompts are tuned on this suite. Report these as regression measurements. A held-out evaluation would require new requests.

- Codex CLI 0.146.0 used ChatGPT with gpt-5.6-luna on the default service tier. The scope was read-only.
- Cursor CLI 2026.10.22-27dcf5f used Composer 2.5 with fast=false in ask mode. Grok 4.6 High scored 160/160 on classification but added progress text to strict retrieval. All phases were repeated with Composer. Cursor also consulted the linked runtime investigation asset.
- Antigravity CLI 1.6.1 used gemini-helium-low in plan mode with only the dispatcher directory added for the session. The qualification requires the explicit initial SKILL.md read even if slash expansion already supplied the dispatcher.
- Claude Code 2.1.117, Grok Build 1.0.116 and OpenCode 1.19.6 used the preinstalled local Qwen3.5 9B via Ollama on GPU. Each native CLI ran with a synthetic home, a real minimal adapter and a loopback protocol translator. The bridge exposes read and skill tools, checks requested paths and forwards the model's chosen calls. Claude used a temporary concise system prompt. Local reasoning was enabled for routing and strict retrieval. OpenCode used native --command expansion. No commercial-provider inference is claimed for these three clients.

The retrieval question is guided. Some clients need absolute filenames. OpenCode passed a topic-guided trial, then returned an empty answer in two variants without that hint. Its final protocol uses explicit sequential waits and line boundaries without a topic cue. The final model response matched the exact sentence after the three native reads. The earlier empty answers remain unexplained. The independent selection probe supplies no target workflow. Only the exact requested retrieval answer counts. Earlier local attempts quoted a whole paragraph or the wrong sentence. Splitting the original reference into one sentence per line preserves all wording. Earlier OpenCode runs with 156 and 155 correct decisions failed scope checks. The final prompt requires checking the leading constraint before the requested action. Earlier Grok Build trials also missed a planning restriction. Each updated routing policy was tested on a fresh complete set. Recheck the full suite after a prompt change.

## Reproduction

Use a trusted checkout, Node 24, Git, PowerShell 7 and the minimal managed install. Keep raw logs private. The offline checks do not start models.

```sh
npm ci --ignore-scripts
npm run verify
node scripts/check-qualification.mjs
node scripts/doctor.mjs --all
```

[Recorded decisions](evidence/behavior.json) are in fixture hash order. The offline checker validates all six clients against the current suite digest, original labels and thresholds. It does not refresh live evidence.

For a new local run set CLAUDE_BIN, GROK_BIN and OPENCODE_BIN to trusted executables when needed. Use a preinstalled local qwen3.5:9b on loopback port 11434. The runner never downloads a model. Each run uses local compute and leaves its private reports under .tmp.

```sh
node scripts/measure-local.mjs claude
node scripts/measure-local.mjs grok
node scripts/measure-local.mjs opencode
```

For hosted runs first check included quota, subscription authentication and spending controls. The switch is an operator attestation, not a billing control. The runner uses new empty Git repositories and checks status before and after each request. The local runner additionally compares file hashes. Review native logs privately for unexpected actions. Do not commit raw conversations or personal paths.

```powershell
./scripts/measure-host.ps1 -Harness codex -IncludedQuotaVerified
./scripts/measure-host.ps1 -Harness cursor -IncludedQuotaVerified
./scripts/measure-host.ps1 -Harness antigravity -IncludedQuotaVerified
```

Combine the six record.json objects in a JSON array and run `node scripts/check-qualification.mjs /path/to/array.json`. Rebuilding a hosted record from retained traces requires `node scripts/record-behavior.mjs HOST PRIVATE_DIRECTORY --verified-clean` after reviewing workspace checks. Use the same command without the flag for local reports. No automatic model retries or paid fallback are configured.
