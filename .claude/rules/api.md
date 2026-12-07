---
paths:
  - "src/lib/api.ts"
  - "src/lib/api-client.ts"
  - "src/pages/**/*.tsx"
  - "src/components/**/*.tsx"
  - "src/lib/hooks/**"
---

# Talking to the backend

- Components and pages call the service layer: `import { api } from '~/lib/api'`
  (`api.appointments.list(...)`, `api.clients.create(...)`, `api.payments...`, `api.auth.me()`).
- New endpoint: add the DTO type to `src/lib/api-client.ts` (`Backend*Dto`), a method to the right
  group in `src/lib/api.ts` (map to frontend types from `~/lib/types` there), then use it.
- `fetchBackend<T>(path, init)` adds `credentials: 'include'` (auth cookie) and `X-Tenant`, unwraps
  `ApiResponse<T>` and throws `BackendError(statusCode, message, errors)`. `fetchBackendPaged<T>`
  returns `items` of a `PagedResult`. Never call `fetch` directly or build absolute URLs.
- Envelope: `{ success, data, message?, errors? }`; paged data is
  `{ items, totalCount, page, pageSize }`.
- Status casing: backend PascalCase (`NoShow`), frontend UPPER_SNAKE (`NO_SHOW`); convert with
  `normalizeStatus()` / `toPascalStatus()`.
- Errors: catch `BackendError` and `toast.error(err.message)` (already Georgian). A 404 with
  "ეს ფუნქცია ჩართული არ არის" means the module is off for this tenant.
