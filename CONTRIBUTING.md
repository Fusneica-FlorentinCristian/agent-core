# Contributing

Start with a failing scenario and a near miss. Search the existing owners in registry/skills.json and the principle and playbook registries. Prefer a structural check over another instruction. A new skill requires a reviewed scope and budget change.

After editing canonical skills run npm run build:index and npm run build:router. Run npm run verify and actionlint. For a source change also verify the lock against GitHub. Include the observed context delta and any unverified behavior in review. Keep fixtures synthetic.

## Protected main

Merge by signed GitHub squash after review of the final head. Required checks are verify (Linux), source-integrity (normalized content and license pins), platform (windows-latest) and platform (macos-latest). Keep the branch up to date and resolve conversations before merging. The repository has one maintainer. Independent approval requires another trusted reviewer.

Run qualification on standard GitHub-hosted runners in the public repository. Keep credentials, raw traces, personal settings and internal plans out of Git. The weekly publisher can propose a report. A maintainer must review the changes and push the resolution. A bot-created workflow may require approval before its initial check runs.
