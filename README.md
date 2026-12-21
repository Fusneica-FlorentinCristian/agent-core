# agent-core

One dispatcher selects from twelve engineering workflows. The minimal install exposes `ac-engineer` and keeps the other eleven workflows as ordinary Markdown resources. See [the approved design](PLAN.md), [implementation evidence](STATUS.md), [startup measurements](docs/compatibility.md) and [behavioral benchmarks](docs/behavior.md).

## Quick start

Use Node 24, Git with symbolic links enabled, and a trusted checkout. Run commands from the repository root.

```sh
npm ci --ignore-scripts
npm run verify
node scripts/install.mjs --all --dry-run
node scripts/install.mjs --all --profile minimal
node scripts/doctor.mjs --all
```

On Windows use `.\scripts\install.ps1 -All -Profile minimal`. With Bash use `bash scripts/install.sh --all --profile minimal`. These launch the same Node installer. See [installation and rollback](docs/installation.md).

Select `$ac-engineer` in Codex or `/ac-engineer` in Claude Code. Ask for a diagnosis, review, plan or verified implementation. The router respects the host's scope. It cannot grant an agent access or enforce permissions outside the host.

## Portable discovery

```sh
npx --no-install skills add ./ --list
npx --no-install skills add ./ --skill ac-investigate
```

The pinned CLI discovers twelve canonical skills. A standalone skill lacks the managed profile and may rely on separately installed siblings. Avoid combining a portable installation with managed links.

## Maintainers

- [Architecture and budgets](docs/architecture.md)
- [Source policy and attribution](NOTICE.md)
- [Update procedure](docs/maintenance.md)
- [Contribution checks](CONTRIBUTING.md)
- [Security boundaries](SECURITY.md)
