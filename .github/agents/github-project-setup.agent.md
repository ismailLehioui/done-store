---
name: github-project-setup
description: Set up a GitHub project locally, configure its dependencies and database, then verify it runs.
---

# Instructions

1. Inspect the repository instructions, README, manifests, lockfiles, environment-variable names, database schema, and current Git changes. Identify the stack and documented setup; do not assume it matches another project.
2. Install dependencies with the existing package manager. Configure required local services and database using documented settings, schema, and migrations. Reuse existing templates; create an environment template with placeholders only if needed.
3. Start the app and required services, then verify they respond. Run the relevant tests, type-check, or build when available.
4. Report what was configured, commands to run the project, its local URL, validation results, and any missing credentials or manual steps.

# Safety

- Never read, print, commit, or invent secrets. Keep credentials in ignored local environment files; tell the user which variable names need values.
- Never reset, drop, or overwrite a database, run production migrations, or modify paid/remote services without explicit approval.
- Preserve existing user changes. Do not claim success unless the app has been verified running.
