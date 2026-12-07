# Verve Reservation - Claude Instructions

## Project Overview

**პროექტი:** Javshani — ჯავშნის პლატფორმა რამდენიმე ბიზნესისთვის (ესთეტიკა, სტომატოლოგია...)
**Multi-tenant:** ორგანიზაცია დგინდება `VITE_TENANT`-ით ან ქვედომენით (`src/lib/tenant.ts`), ბექენდს ეგზავნება `X-Tenant` header.
`TenantProvider` იტვირთავს `/api/tenant`-ს: `useTenant().hasModule()`, `term()` ტერმინოლოგიისთვის, `RequireModule` გვერდებისთვის.
**Type:** Vite + React + React Router + Tailwind CSS v4 + TypeScript (SPA)
**Backend:** .NET 10 (ASP.NET Core) — separate repo (`tline-reservation-backend`)
**Purpose:** ადმინისტრატორის ინსტრუმენტი კლიენტების ჩასაწერად

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Build | Vite 6 |
| UI | React 19 |
| Routing | React Router 7 |
| Styling | Tailwind CSS v4 (`@theme` directive) |
| Language | TypeScript (strict mode) |
| Backend | .NET 10 ASP.NET Core (separate project) |
| Auth | HttpOnly cookie (`auth-token`), JWT |
| Icons | Lucide React |
| Font | Noto Sans Georgian |

---

## Project Structure

```
tline-reservation/
├── index.html                    # Vite entry point
├── vite.config.ts                # Vite config (react plugin, ~ alias)
├── tsconfig.json
├── biome.json
├── postcss.config.mjs
├── package.json
├── .env.development              # VITE_API_URL= (empty — Vite proxy forwards /api → backend)
└── src/
    ├── main.tsx                  # ReactDOM.createRoot entry
    ├── App.tsx                   # BrowserRouter + AuthProvider + Routes
    ├── index.css                 # Tailwind + @theme design tokens
    ├── pages/
    │   ├── HomePage.tsx          # Calendar view (index route)
    │   ├── LoginPage.tsx
    │   ├── AppointmentsPage.tsx
    │   ├── NewAppointmentPage.tsx
    │   ├── AppointmentDetailPage.tsx
    │   ├── ClientsPage.tsx
    │   ├── ClientDetailPage.tsx
    │   ├── ServicesPage.tsx
    │   ├── ProductsPage.tsx
    │   ├── ReportsPage.tsx
    │   └── SettingsPage.tsx
    ├── components/
    │   ├── auth/AuthProvider.tsx  # Auth context, login/logout
    │   ├── layout/
    │   │   ├── ProtectedLayout.tsx  # Auth guard + layout shell
    │   │   ├── Sidebar.tsx
    │   │   ├── Header.tsx
    │   │   └── MobileNav.tsx
    │   ├── calendar/CalendarView.tsx
    │   ├── specialists/SpecialistPicker.tsx
    │   └── ui/                   # Button, Input, Modal, Select, TimePicker, etc.
    ├── lib/
    │   ├── api-client.ts         # HTTP client (fetchBackend, Backend DTOs)
    │   ├── api.ts                # API service layer (api.appointments.*, etc.)
    │   ├── auth.ts               # parseJwt, AuthUser type
    │   ├── types.ts              # Frontend types
    │   ├── utils.ts              # cn() helper
    │   ├── hooks/
    │   │   ├── useDebounce.ts
    │   │   ├── useOnlineStatus.ts
    │   │   └── useSettings.ts
    │   └── utils/
    │       ├── date.ts           # UTC+4 / Asia/Tbilisi
    │       ├── phone.ts          # Georgian phone format
    │       └── constants.ts
    └── i18n/ka.ts                # Georgian translations
```

---

## API Architecture

**Vite dev proxy** — `/api/*` requests proxied to backend via `vite.config.ts`:
- `src/lib/api-client.ts` — low-level HTTP client with `credentials: 'include'`
- `src/lib/api.ts` — high-level API service with data enrichment
- Dev: Vite proxy `/api` → `http://localhost:5114` (backend port)
- Prod: configure reverse proxy (nginx, etc.)
- Auth: HttpOnly cookie (`auth-token`) set by backend on login

```typescript
import { api } from '~/lib/api';

// Usage
const appointments = await api.appointments.list({ startDate, endDate });
const client = await api.clients.getById(id);
await api.auth.login(username, password);
```

---

## Quick Commands

```bash
# Dev
npm run dev          # Vite dev server on :5173

# Build
npm run build        # tsc + vite build → dist/

# Type check
npx tsc --noEmit

# Lint
npx biome check src/

# Format
npx biome format --write src/
```

---

## Path Alias

```
~/  →  ./src/
```

```typescript
import { api } from '~/lib/api';
import { Button } from '~/components/ui/Button';
import type { Appointment } from '~/lib/types';
```

---

## Color System (Aesthetic Center Theme)

| Token | გამოყენება |
|-------|------------|
| `cream-*` (50-200) | ფონები - თბილი, ელეგანტური |
| `primary-*` (50-950) | #8b6f5c - მთავარი ფერი |
| `accent-*` (50-950) | აქცენტი (rose/gold) |
| `status-scheduled` | ლურჯი - დაგეგმილი |
| `status-completed` | მწვანე - შესრულებული |
| `status-cancelled` | ნაცრისფერი - გაუქმებული |
| `status-noshow` | წითელი - არ გამოცხადდა |
| `danger` | წითელი - შეცდომები |
| `success` | მწვანე - წარმატება |

---

## Primitives

| Primitive | აღწერა |
|-----------|--------|
| `TAILWIND_FIRST.md` | Tailwind-only styling |
| `TYPESCRIPT_STRICT.md` | No any, interface vs type |
| `BIOME_LINTING.md` | 2 spaces, single quotes, semicolons |
| `COMPONENT_PATTERNS.md` | Named exports, Props |
| `DESIGN_TOKENS.md` | Colors, typography, spacing |
| `IMPORT_CONVENTIONS.md` | Path alias, import ordering |
| `GIT_RULES.md` | Git workflow |
| `GEORGIAN_UI.md` | ქართული ინტერფეისის სტანდარტი |
| `DATE_TIME.md` | Asia/Tbilisi, date formatting |

## Agents

| Agent | აღწერა |
|-------|--------|
| `code-reviewer.md` | Code review |
| `design-auditor.md` | Design consistency checker |

## Skills

| Skill | ტიპი | აღწერა |
|-------|------|--------|
| `/check` | user-only | Biome lint + TypeScript type-check ერთად |
| `/new-component` | user + auto | ახალი კომპონენტის scaffold |

## Key Patterns

- **SPA**: Static build, no SSR — deploy as static files
- **Auth**: JWT in HttpOnly cookie (`auth-token`), 2 roles: SUPERADMIN + ADMIN
- **API calls**: `credentials: 'include'` — browser sends cookie automatically
- **Vite proxy**: Dev mode — `/api` → `localhost:5114`, no CORS issues
- **Appointment flow**: Phone → Specialist → Services (multi) → DateTime → Confirm
- **Specialists**: 3 fixed (მანიკურის სპეციალისტი, კოსმეტოლოგი, ეპილაციის სპეციალისტი)
- **Timezone**: ყველა დრო Asia/Tbilisi (UTC+4)
