---
name: new-component
description: Scaffold a new React component (generic UI primitive or feature component) that follows the project's component, styling, TypeScript and Georgian UI conventions. Use when creating a new component.
argument-hint: "<ComponentName> - <what it does>"
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(npx biome check *)
---

Create the component described in: $ARGUMENTS
(e.g. `TimeSlotPicker - pick a free time slot`).

1. Search `src/components/` for something similar to extend or reuse first.
2. Decide the location: a generic primitive goes in `src/components/ui/<Name>.tsx`, a domain
   component in `src/components/<feature>/<Name>.tsx`.
3. Write it from [template.md](template.md), following `.claude/rules/components.md`,
   `styling.md`, `typescript.md` and `georgian-ui.md`.
4. Add any new Georgian strings to `src/i18n/ka.ts`. Use `term()` for industry-specific nouns.
5. Run `npx biome check --write <new file>` and then `npx biome check <new file>`.
6. Report the file path and tick the checklist from the template.
