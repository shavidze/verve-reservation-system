---
name: add-module
description: Add or wire up a tenant-toggleable module (e.g. waitlist, treatment plans, odontogram) in the frontend - module key, route guard, nav visibility, terminology. Use when a feature should only appear for tenants that have the module enabled.
argument-hint: "<module-key> - <feature>"
---

Wire the module described in: $ARGUMENTS

Modules are enabled per tenant in the backend catalog database. The frontend learns them from
`/api/tenant` (`TenantProvider`) and the backend blocks disabled modules with 404. The core
(calendar, clients, specialists, services, payments, SMS, analytics) is never a module.

## Steps

1. **Key**: make sure the key exists in `MODULES` in `src/lib/tenant.ts`, spelled exactly like the
   backend constant in `src/Javshani.Common/Tenancy/ModuleKeys.cs` (kebab-case, e.g. `treatment-plans`).
   A new key needs the backend side too (`ModuleKeys`, `[RequiresModule]`, industry template defaults);
   say so if it is missing.
2. **Route**: wrap the page element in `src/App.tsx`:
   `<RequireModule module={MODULES.x}><XPage /></RequireModule>`.
3. **Navigation**: give the nav item `module: MODULES.x` in `src/components/layout/Sidebar.tsx` and
   `MobileNav.tsx`; both filter items with `hasModule(item.module)`.
4. **Inside other screens**: hide buttons, columns, tabs and form fields that belong to the module with
   `const { hasModule } = useTenant();`. Never assume a module is on.
5. **Terminology**: use `term(key, fallback)` for nouns that differ per industry; add a new `TermKey`
   only if the backend's `IndustryTemplates` provides it.
6. **API**: add the DTOs/methods in `src/lib/api-client.ts` / `src/lib/api.ts`. A 404 with
   "ეს ფუნქცია ჩართული არ არის" means the module is off; do not show it as a crash.
7. Run `/check`.

## Checklist

- [ ] `MODULES` key matches backend `ModuleKeys`
- [ ] Route wrapped in `RequireModule`
- [ ] Nav items (desktop + mobile) carry `module: MODULES.x`
- [ ] Module-specific UI elsewhere gated by `hasModule`
- [ ] Industry nouns via `term()`
- [ ] Tested with the module on and off (toggle it for a local tenant in the catalog database)
