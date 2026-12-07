---
name: new-page
description: Create a new route/page in the React Router SPA - page component, route registration in App.tsx, navigation entry, API calls and Georgian copy. Use when adding a new screen or URL.
argument-hint: "</path> - <what the page does>"
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(npx biome check *), Bash(npx tsc --noEmit*)
---

Create the page described in: $ARGUMENTS
(e.g. `/waitlist - list of clients waiting for a free slot`).

1. Pick the path and a component name `<Name>Page` in `src/pages/<Name>Page.tsx`.
2. Write the page from [templates.md](templates.md) (list page or form page), following
   `.claude/rules/components.md`, `api.md`, `styling.md`, `georgian-ui.md`.
3. If data is needed, add the DTO to `src/lib/api-client.ts` and a method to `src/lib/api.ts`
   (the backend endpoint must exist; if not, say so).
4. Register the route in `src/App.tsx` inside the `ProtectedLayout` route (or next to `/login` if public).
5. Add a nav entry in `src/components/layout/Sidebar.tsx` and, if it belongs on mobile,
   `MobileNav.tsx`, with a Georgian label in `ka.nav`.
6. If the feature is a tenant module, wrap the route in `<RequireModule module={MODULES.x}>` and give
   the nav items `module: MODULES.x` (see the `add-module` skill). SUPERADMIN-only pages go in the
   `isSuperAdmin` block of the nav lists.
7. Run `npx biome check --write` on the changed files, then `npx tsc --noEmit`.
8. Report files changed and tick the checklist in the template.
