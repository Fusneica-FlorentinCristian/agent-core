# Security

Run the installer only from a trusted checkout. The installer and dependencies execute local code. Imported text is untrusted. Never supply secrets to a third-party skill or grant a model new access through a routing hint. Keep credentials, private paths and user data out of fixtures and PR reports.

Report suspect upstream changes privately to the repository owner. Suspend publication, preserve the affected revision and digests, and inspect local ownership before rollback. The GitHub Actions PR permission also permits approval at repository level. No provided job uses approval or merge operations. Review all workflow edits before merging.
