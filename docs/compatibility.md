# Startup study for issue 1

See [behavior qualification](behavior.md) for the later strict-output and routing measurements. The original observations below preserve earlier failures and model versions.

Windows, 2026-12-21. Minimal profile with one exposed dispatcher. Cold here means a fresh CLI conversation with a short READY request and no requested tools. Cache accounting differs across hosts. A single observed input total includes the host, task, tools, project and unrelated user skills. It cannot establish the marginal cost of agent-core.

| CLI | Model and scope | Observed startup input | Activation evidence |
| --- | --- | ---: | --- |
| Codex 0.146.0 | gpt-5.6-luna, default tier, user install | 17,410 | $ac-engineer, three direct reads, exact ending |
| Cursor 2026.10.22-27dcf5f | Grok 4.6 High, fast=false, user install | 35,793 | /ac-engineer, three direct reads, introduction before correct sentence |
| Antigravity 1.6.1 | gemini-helium-low, plan mode, user install | 26,712 | /ac-engineer, dispatcher and three direct reads, exact answer with scoped --add-dir |
| Claude Code 2.1.117 | local Qwen3.5 4B, project adapter | 9,111 | /ac-engineer expanded, guided Read calls reached evidence, initial answer summarized |
| Grok Build 1.0.116 | local Qwen3.5 4B, isolated home | 2,488 | /ac-engineer expanded, three read_file calls, quoted correct sentence with prefix |
| OpenCode 1.19.6 | local Qwen3.5 4B, isolated home | 3,079 | --command ac-engineer expanded dispatcher, three guided reads, full paragraph returned |

[Hosted CLI counts](evidence/native-traces.jsonl) preserve cache fields separately. Cursor reported 1,152 cache reads on startup. Codex and Antigravity reported zero. Codex used a test folder inside the checkout for startup and an empty directory for activation. Its existing skill list triggered a description compression warning at the host's 2% budget. Cursor and Antigravity ran in temporary folders. The startup probes preceded the last reference fix. These counts are observations of the installation environment. No subtraction across models or turns is valid.

[Local startup counts](evidence/local-startup.jsonl) are actual Ollama prompt_eval_count values after chat conversion and filtering tools to read and skill operations. Each native client sent requests to loopback with isolated settings. No Anthropic, xAI or OpenCode cloud generation was tested. Model cost estimates computed by clients from local usage are synthetic. Local activation trials used explicit file guidance, so reaching a reference proves accessibility and expansion only. The activation trials used separate fixtures from the startup pairs. OpenCode also demonstrated the skill tool independently. The Grok prompt supplied the absolute dispatcher root, route index and workflow, leaving the model to resolve the last file. The OpenCode and Claude prompts supplied all three absolute filenames. In OpenCode use run --command ac-engineer to expand before the first model call. In Claude Code use the slash command. These guided trials ran with a temporary local protocol bridge. The committed automated replay exercises the same tool path deterministically.

[Selected local model trials](evidence/local-activation.jsonl) distinguish tool execution from output accuracy. Claude Code with the default prompt read all three resources and produced a summary. A shorter system prompt and a request for the final six words still elicited words from the preceding sentence. A question specifically about sensitive inputs elicited the exact instruction in a separate run, with only the evidence file read. This leaves the original end-to-end output check open. Cursor, Grok and OpenCode included the correct sentence with additional text. Retain the exact-output criterion for retesting. No prompt or model defaults were changed in the user's configuration.

## Startup isolation

[Paired native requests](evidence/native-transport.jsonl) came from the actual CLIs with a scripted loopback endpoint. The endpoint controlled tool choice. No model selected a workflow in this test. Each pair uses a new home and Git repository.

| CLI | No skill, bytes | Minimal, bytes | Difference | First activation request |
| --- | ---: | ---: | ---: | --- |
| Claude Code | 41,182 | 41,292 | +110 | Dispatcher body |
| Grok Build | 46,404 | 46,675 | +271 | Dispatcher body |
| OpenCode | 12,410 | 12,720 | +310 | Metadata, followed by skill tool |

All three plain prompts exposed the name without the dispatcher body, route table, workflow or evidence. The serializations include dynamic IDs and paths. serializedTokens estimates the full JSON with the larger of two tokenizers. Claude's own /context estimate attributed 25 tokens to ac-engineer. No reliable isolated hosted delta was measured for the other three hosts.

## Reproduction

Run npm ci --ignore-scripts and npm run build. Use trusted native executables. Set CLAUDE_BIN, GROK_BIN and OPENCODE_BIN to absolute executable paths when absent from PATH. The following commands run the scripted checks, then optionally a CPU-only startup with a preinstalled local qwen3.5:4b on port 11434. The local measurement never dispatches generated tools.

```sh
node scripts/evaluate-skills.mjs --transport
node scripts/native-transport.mjs claude plain --local-startup
node scripts/native-transport.mjs grok plain --local-startup
node scripts/native-transport.mjs opencode plain --local-startup
```

For subscription checks, confirm included quota and standard service first. Keep raw JSONL private. Use a fresh temporary working directory and redirect stdout. The Codex prompt starts with a literal dollar sign. For the plain case substitute "Return only READY. No tools." and omit the extra Antigravity directory. Run the analyzer from the checkout.

```sh
codex exec --ignore-user-config --ephemeral --skip-git-repo-check -s read-only -m gpt-5.6-luna -c 'service_tier="default"' -c 'model_reasoning_effort="low"' --json '$ac-engineer Read-only qualification. Using your managed route index select ac-verify, read its evidence reference and return the final sentence verbatim. No edits, no internet.'
cursor-agent -p --mode ask --trust --model 'grok-4.6[effort=high,fast=false]' --output-format stream-json '/ac-engineer Use the managed route index to select ac-verify and read its evidence reference. Return only the final sentence verbatim. Read only.'
agy --add-dir "$HOME/.agents/skills/ac-engineer" -p '/ac-engineer Load the ac-engineer skill through the native skill or file reader. Use view_file only, never shell commands or external tools. Read its route table, ac-verify and the evidence resource. Return only the last sentence of the resource verbatim. No edits.' --model gemini-helium-low --mode plan --output-format stream-json --print-timeout 120s
node scripts/inspect-trace.mjs codex activate /private/codex.jsonl
node scripts/inspect-trace.mjs cursor activate /private/cursor.jsonl
node scripts/inspect-trace.mjs antigravity activate /private/agy.jsonl
```

Select plain or activate as the second argument. The inspector returns a nonzero exit code for an inexact response. Review raw tool arguments privately for scope. The analyzer checks suffixes, counts and outcomes. It is not a command sandbox.

## Regression and acceptance boundaries

Codex and Cursor initially searched for a secondary file relative to the wrong directory. The generated workflows now identify a skill-root asset path. The corrected traces have no failed read. Antigravity denied out-of-workspace reads with both junctions and hard links, returning SUCCESS with an empty response. A real project folder worked. The session-only directory in the command above worked against the installed junction, with the settings hash unchanged. Keep existing permission boundaries.

These are explicit activation and startup checks. The 160 deterministic classifier cases do not measure model selection. For broader behavioral acceptance, sample a typo, regression, new behavior, ambiguous API, review-only task, plan-only task, explicit invocation, unavailable permission, duplicate path and local project rule per host. Record workspace hashes, commands and scope violations. Require at least 95% correct routing and at most 5% unnecessary activation with zero scope violations. No claim of that rate follows from one explicit challenge.
