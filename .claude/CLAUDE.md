# Javshani frontend

Admin SPA for **Javshani**, a multi-tenant booking platform for several kinds of business
(aesthetics centres, dental clinics, ...). Staff use it to book clients, manage the calendar,
services, specialists, payments and reports. Forked from the single-tenant "Verve" app, so some
names (`verve` package name, `ka.app.name`, `rdp-verve` CSS class) still say Verve.

- Backend: separate repo `shavidze/verve-reservation-system-api` (.NET 10, EF Core, SQL Server).
- The product UI is **Georgian**. Code, comments, commits and everything in `.claude/` are English.

## Commands

```bash
npm install
VITE_TENANT=sense npm run dev   # http://localhost:5173, /api proxied to http://localhost:5114
npm run build                   # tsc -b && vite build -> dist/
npm run lint                    # biome check src/
npx biome check --write src/    # lint + format + organize imports
npx tsc --noEmit                # type-check only
```

There is no test runner. Verify with lint + type-check (`/check`), then in the browser.

## Stack

Vite 6, React 19, React Router 7 (`react-router-dom`), TypeScript strict, Tailwind CSS v4
(`@theme` tokens in `src/index.css`), Biome, lucide-react icons, react-hot-toast,
react-day-picker + date-fns, vite-plugin-pwa (service worker + web push). Font: Noto Sans Georgian.

## Architecture

- `src/App.tsx`: `BrowserRouter > TenantProvider > AuthProvider > Routes`. All authenticated pages
  are children of `ProtectedLayout` (sidebar, header, mobile nav, `<Outlet />`). Public routes:
  `/login`, `/review/:token`.
- `src/pages/*Page.tsx`: one component per route, named export. Index route = `AppointmentsPage`.
- `src/components/{ui,layout,calendar,payments,analytics,specialists,tenant,auth,pwa}/`.
- `src/lib/api-client.ts`: `fetchBackend` / `fetchBackendPaged`, `BackendError`, backend DTO types.
  Adds `credentials: 'include'` and the `X-Tenant` header and unwraps `{ success, data, message, errors }`.
- `src/lib/api.ts`: the `api.*` service layer (normalises statuses, enriches DTOs). Pages call this.
- `src/lib/types.ts` frontend types, `src/lib/utils.ts` `cn()`, `src/lib/utils/date.ts` Tbilisi
  date helpers, `src/lib/hooks/`, `src/i18n/ka.ts` all Georgian UI strings.

### Multi-tenancy

- Tenant slug: `VITE_TENANT` (local dev) or the first subdomain (`sense.javshani.ge` -> `sense`);
  see `src/lib/tenant.ts`. Every request sends it as `X-Tenant` (via `fetchBackend`).
- `TenantProvider` (`src/components/tenant/TenantProvider.tsx`) loads `/api/tenant` before the app
  renders: name, enabled modules, terminology, branding.
- `useTenant()` gives `tenant`, `hasModule(MODULES.x)` and `term(key, fallback)`.
  Wrap optional pages in `<RequireModule module={MODULES.x}>` and give their nav items
  `module: MODULES.x` (Sidebar/MobileNav filter with `hasModule`). Use `term('clients', ka.nav.clients)` wherever a label differs by industry
  (client/patient, specialist/doctor, service/procedure).
- Module keys in `MODULES` must match the backend's `ModuleKeys`. Use the `add-module` skill.

### Auth

JWT in an HttpOnly `auth-token` cookie set by the backend; the token is only valid for the tenant
that issued it. Roles: `SUPERADMIN` (everything) and `ADMIN` (day-to-day work). `useAuth()` in
`src/components/auth/AuthProvider.tsx` exposes `user` and `isSuperAdmin`.

### Dev and deploy

- `.env.development` leaves `VITE_API_URL` empty so requests stay relative and Vite proxies `/api`.
- Production is a static build on Vercel (`vercel.json` SPA rewrite). The `/api` rewrite to the new
  API host is not configured yet (see `README.md`).

## Conventions

Detailed rules live in `.claude/rules/` and load automatically for matching files:
`typescript.md`, `components.md`, `styling.md`, `georgian-ui.md`, `date-time.md`, `api.md`,
`git.md`, `plans.md`.

Short version:
- Named exports only; `interface XProps`; no `any`, no `@ts-ignore`.
- Tailwind classes with design tokens (`cream-*`, `primary-*`, `accent-*`); no inline styles,
  CSS modules or hex values in class names.
- User-facing text in Georgian, from `~/i18n/ka.ts`; dates via `~/lib/utils/date` (Asia/Tbilisi).
- Data access only through `api.*` from `~/lib/api`, never raw `fetch`.
- `~/` alias for `src/`; let Biome order imports.

## Workflow

- Before committing: run `/check` (Biome + tsc). Fix every error.
- After changes touching 3+ files: run the `code-reviewer` agent.
- Approved plans go to `docs/plans/` (see `.claude/rules/plans.md`).
- Changing an API contract? The backend repo must change in step; keep DTO types in
  `src/lib/api-client.ts` aligned with the backend DTOs.

## Skills and agents

| Name | Kind | Use for |
|------|------|---------|
| `/check` | skill (user) | Biome + TypeScript check |
| `/new-page` | skill | New route/page |
| `/new-component` | skill | New UI or feature component |
| `/add-module` | skill | New tenant-toggleable module (frontend side) |
| `code-reviewer` | agent | Review changed code against these conventions |
| `design-auditor` | agent | Visual consistency of UI code |
| `qa-engineer` | agent | Test a finished feature, with safe test-data cleanup |
| `ui-ux-designer` | agent | Flow and layout proposal before building |
| `architect` | agent | Cross-cutting or cross-repo design decisions |
| `frontend-developer` | agent | Delegated implementation of a well-defined UI task |
| `docs-explorer` | agent | Look up current library docs |

`docs/design/` holds the design system notes (tokens, layout, components).
