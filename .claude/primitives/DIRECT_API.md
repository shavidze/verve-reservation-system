# DIRECT_API

## არქიტექტურა

Frontend (Vite SPA) პირდაპირ უკავშირდება .NET backend-ს. Proxy layer არ არის.

```
Browser  →  fetch(VITE_API_URL + '/api/...')  →  .NET Backend
         ←  JSON { success, data, message }   ←
```

### Auth: HttpOnly Cookie

- Backend Login endpoint აყენებს `auth-token` HttpOnly cookie-ს
- ყველა request-ში `credentials: 'include'` — browser ავტომატურად გაგზავნის cookie-ს
- JavaScript-ს cookie-ზე წვდომა არ აქვს (HttpOnly)

---

## API Client — 2 ფენა

### 1. Low-level: `~/lib/api-client.ts`

```typescript
import { fetchBackend, fetchBackendPaged, BackendError } from '~/lib/api-client';

// GET — single object
const client = await fetchBackend<BackendClientDto>('/api/clients/1');

// GET — paged list (extracts items[])
const clients = await fetchBackendPaged<BackendClientDto>('/api/clients?pageSize=100');

// POST/PUT/DELETE
const created = await fetchBackend<BackendAppointmentDto>('/api/appointments', {
  method: 'POST',
  body: JSON.stringify(payload),
});
```

### 2. High-level: `~/lib/api.ts`

```typescript
import { api } from '~/lib/api';

// Enriched data — joins services, normalizes statuses
const appointments = await api.appointments.list({ startDate, endDate });
const detail = await api.appointments.getById(id);

// CRUD
await api.clients.create({ firstName, lastName, phone });
await api.appointments.update(id, { status: 'COMPLETED' });
await api.payments.markPaid(appointmentId, 'Cash');

// Auth
await api.auth.login(username, password);
await api.auth.logout();
const user = await api.auth.me();
```

---

## Backend Response Format

```typescript
// წარმატება
{ success: true, data: T, message?: string }

// Paged
{ success: true, data: { items: T[], totalCount, page, pageSize } }

// შეცდომა
{ success: false, message: string, errors?: Record<string, string> }
```

---

## Error Handling

```typescript
import { BackendError } from '~/lib/api-client';

try {
  await api.appointments.create(data);
  toast.success(ka.common.success);
} catch (err) {
  if (err instanceof BackendError) {
    toast.error(err.message);  // Georgian message from backend
  }
}
```

---

## Status Normalization

Backend იყენებს PascalCase, frontend — UPPER_SNAKE_CASE:

```
Backend → Frontend: "Scheduled" → "SCHEDULED", "NoShow" → "NO_SHOW"
Frontend → Backend: "COMPLETED" → "Completed", "NO_SHOW" → "NoShow"
```

`normalizeStatus()` და `toPascalStatus()` ფუნქციები ამას ავტომატურად აკეთებენ.

---

## არასწორი მაგალითი

```typescript
// არა — პირდაპირი fetch backend-ზე credentials გარეშე
const res = await fetch('http://localhost:5006/api/clients');

// სწორი — api service-ის გამოყენება
const clients = await api.clients.list();

// არა — relative path (proxy არ არის)
const res = await fetch('/api/appointments');

// სწორი — api service
const appointments = await api.appointments.list();
```

## როდის გამოვიყენო?

როცა backend-თან კომუნიკაციის კოდს წერ.
