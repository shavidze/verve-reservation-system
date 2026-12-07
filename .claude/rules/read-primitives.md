# Mandatory: Read Primitives Before Writing Code

BEFORE writing or editing ANY code, you MUST:

1. Identify which primitives apply using this table
2. Read each matching primitive file with the Read tool
3. Only then start writing code

## Trigger Table

| Changing... | Read primitive |
|-------------|---------------|
| Component (new or existing) | `COMPONENT_PATTERNS.md` |
| Date, Calendar, date picker | `DATE_TIME.md` |
| Styles, colors, spacing | `DESIGN_TOKENS.md`, `TAILWIND_FIRST.md` |
| TypeScript types, interfaces | `TYPESCRIPT_STRICT.md` |
| Imports, path aliases | `IMPORT_CONVENTIONS.md` |
| Georgian text, ka.ts | `GEORGIAN_UI.md` |
| New page | use `/new-page` skill |
| New component (scaffold) | use `/new-component` skill |
| Git commit | `GIT_RULES.md` |

## After Writing Code

- Run `/check` skill before committing
- If 3+ files changed, run `code-reviewer` agent

## No Exceptions

"Small fix" is not an excuse to skip primitives. The table above applies to ALL changes.
