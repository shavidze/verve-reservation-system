---
paths:
  - "src/**/*.{ts,tsx}"
---

# TypeScript

- Strict mode. No `any` (use `unknown` and narrow), no `@ts-ignore`, no `as any as X`.
- `interface` for object shapes and component props (`interface XProps`);
  `type` for unions, tuples and aliases, e.g. `type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'`.
- Frontend domain types live in `~/lib/types`; backend DTO shapes (`Backend*Dto`) in `~/lib/api-client`.
  Keep `Backend*Dto` in sync with the backend's C# DTOs.
- Use `import type { ... }` (or inline `type`) for type-only imports.
- Event handlers: `React.ChangeEvent<HTMLInputElement>`, `React.FormEvent`, etc.
- Imports use the `~/` alias (`~/lib/api`), never deep relative paths. Import order is decided by
  Biome's organize-imports; run `npx biome check --write <files>` instead of ordering by hand.
- Biome style: 2 spaces, single quotes, semicolons, line width 100.
