---
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
  - "src/App.tsx"
---

# Components and pages

- Function components with **named exports** only. No default exports, no class components,
  no `forwardRef` (React 19 passes `ref` as a prop), no `'use client'` (this is a Vite SPA).
- Props: `interface XProps`, destructured with defaults in the signature. Accept `className?: string`
  and merge it last with `cn()` from `~/lib/utils`. When wrapping a native element, extend its
  attributes (`ButtonHTMLAttributes<HTMLButtonElement>`) and spread `...props`.
- Location: generic primitives in `src/components/ui/`, feature components in
  `src/components/<feature>/`, route components in `src/pages/<Name>Page.tsx`.
- Reuse existing UI primitives (`Button`, `Input`, `Select`, `Modal`, `ConfirmDialog`, `Calendar`,
  `Popover`, `SegmentedControl`, `StatusBadge`, ...) before writing new ones.
- Data: load via `api.*` in `useEffect` with `loading` state; show a skeleton
  (`bg-cream-100/200 animate-pulse`), an informative empty state and a toast on error.
- Routing (React Router 7): register routes in `src/App.tsx` under `ProtectedLayout`. Use
  `Link to=...`, `useNavigate`, `useParams`, `useSearchParams`, `useLocation` from `react-router-dom`.
  Never `next/*` imports or `href` on `Link`.
- Tenant-aware UI: module-gated pages are wrapped in `<RequireModule module={MODULES.x}>` and their
  nav items in `Sidebar.tsx` / `MobileNav.tsx` carry `module: MODULES.x` (filtered by `hasModule`). Industry-specific nouns
  come from `term(key, fallback)` (see `useTenant()`).
- Role-gated UI: use `useAuth().isSuperAdmin`; the backend enforces roles too.
- Biome flags array-index keys; give repeated elements a stable key.
