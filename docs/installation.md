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
