---
name: check
description: Run Biome lint/format checks and the TypeScript type-check on the frontend and summarise the results. Use before committing.
disable-model-invocation: true
argument-hint: "[files...]"
allowed-tools: Bash(npx biome check *), Bash(npx tsc --noEmit*)
---

Run both checks and report the results.

1. `npx biome check $ARGUMENTS` (with no arguments: `npx biome check src/`).
2. `npx tsc --noEmit` (always whole project; types are cross-file).
3. Group findings by category: lint, format, import order, type errors. Give file:line for each.
4. End with a one-line summary: files checked, errors, warnings.

Formatting and import-order issues can be fixed with `npx biome check --write <files>`; offer that
rather than fixing type errors silently.
