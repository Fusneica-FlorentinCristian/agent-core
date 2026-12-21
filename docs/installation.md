# Installation and rollback

Use one scope. The default profile is minimal. The installer stores content-addressed builds and its installation manifest below ~/.config/agent-core. Windows uses directory junctions. Linux and macOS use directory symlinks.

```sh
node scripts/install.mjs --all --dry-run
node scripts/install.mjs --harness codex,claude --profile explicit
node scripts/install.mjs --project /absolute/project/path --dry-run
node scripts/install.mjs --sandbox .tmp/sample
node scripts/doctor.mjs --sandbox .tmp/sample
node scripts/uninstall.mjs --sandbox .tmp/sample
```

Choose one of these scopes. A project stores managed state under .agent-core. Keep it out of version control. Existing project instruction files stay unchanged. For projects with their own policies, select the dispatcher explicitly. The launcher scripts run relative to the checkout, so use absolute project paths.

The all-host profile installs through shared .agents/skills and .claude/skills. The minimal links resolve to the same physical dispatcher. Do not separately install a plugin for a host already scanning these paths. Inspect the host selector after restart. A host that lacks shared discovery can use a native single-host installation instead.

Use explicit for all twelve named skills with automatic invocation disabled on supporting hosts. Adaptive permits native selection. Minimal uses one discoverable dispatcher. The eleven internal workflows remain readable files.

## Antigravity headless reads

In a trusted project, expose just the installed dispatcher to the session. Run doctor first from the checkout. Use the same model and quota checks as for any other generation. This example uses a standard model and plan mode.

```sh
agy --add-dir "$HOME/.agents/skills/ac-engineer" --mode plan --model gemini-helium-low -p '/ac-engineer Read the managed route table and summarize ac-verify. Use only file reads.'
```

With only the global install, skill discovery can succeed while the workspace boundary denies the next file read. Check the actual answer and denied_actions even when the CLI reports SUCCESS. Adding the dispatcher directory exposes its files for this session. Keep the existing junction, saved permissions and other skill directories intact.

## Recovery

Run `node scripts/doctor.mjs`. For a missing owned link, use `node scripts/install.mjs --repair`. A changed link, unexpected build, conflicting profile or foreign entry stops installation. Inspect the conflict without deleting another tool's files.

Before changing versions or profiles run `node scripts/uninstall.mjs --all --dry-run` and then `node scripts/uninstall.mjs --all` from the installed revision. Repeat any original project or sandbox scope switch. Uninstall preserves immutable build cache directories and removes only verified owned links and the manifest. Reinstall a known good revision to roll back. After a crash check for an active installer before manually recovering a stale install.lock.

## Optional automatic updates for the all-host minimal install

Use a trusted, fixed copy of the updater, compiler, schemas and locked dependencies from the public repository. Keep the scheduled command outside development checkouts. Run the initial enrollment against a matching managed installation with node scripts/update-public.mjs. Schedule that same command under your user account without elevation. One hourly check is sufficient. No model, personal token, local runner or background agent is required.

The updater checks the signed public main commit. A new revision must advance the previous pin, match the merged PR tree and pass all four GitHub Actions checks. It fetches Git objects into an isolated temporary directory and reads only allowed data files. The locally trusted compiler must reproduce registry/minimal.sha256. After changing skills, regenerate this digest with node scripts/minimal-digest.mjs and commit the resulting single line alongside the source.

The two managed links share one version. A missing link, conflicting install, local edit, unverified revision, compiler mismatch or network failure stops adoption. Inspect ~/.config/agent-core/public.json for the active revision, fingerprint and prior build. Existing sessions can cache discovery until the next session. Antigravity headless still needs the session directory grant described above.

Disable the schedule before manual maintenance. A failed link swap attempts rollback. A process killed mid-swap can leave a stale lock or mixed links. Inspect the installation manifest and receipt before recovering owned links. Keep the previous cached build for rollback. To reset enrollment archive the receipt outside discovery, restore the matching managed installation and run the verified updater again. Updater code and dependency changes require a separate trusted installation.

## Shared discovery checks

A shared skill can be listed before the host has permission to read its linked references. Resolve the physical directory again at session start after updates. For Claude Code and Antigravity headless runs use --add-dir with that directory when required. For OpenCode allow the specific directory for the session if prompted. Preserve existing permission decisions. No automatic installer grants workspace access.

After building, run node scripts/native-transport.mjs HOST plain --shared and repeat with activate for claude, grok and opencode. The clients must be installed or selected through their binary environment variables. The scripted loopback probe creates an isolated home, links both discovery roots to one minimal build and checks the order of native reads. Claude and OpenCode receive session-scoped access in this probe. It does not exercise hosted inference.
