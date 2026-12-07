# 010 — Create Reservation from Client Search

**Status**: Completed
**Priority**: Medium
**Created**: 2026-02-19

## Context

When a client calls, staff searches for them in the Clients page. Currently, to create a reservation they must navigate to `/appointments/new` and re-enter the phone number. This adds a direct "create reservation" action from client search results, pre-filling client data and skipping the phone lookup step.

## Approach

Use `?clientId=X` query parameter (follows existing `?date=` pattern). `NewAppointmentPage` fetches client by ID and starts at Step 2 (specialist).

## Key Files

| File | Action |
|------|--------|
| `src/i18n/ka.ts` | Add `client.newAppointment` translation |
| `src/pages/ClientsPage.tsx` | Add CalendarPlus icon button per client row |
| `src/pages/ClientDetailPage.tsx` | Add CalendarPlus button next to edit |
| `src/pages/NewAppointmentPage.tsx` | Accept `clientId`, skip Step 1 |

## Verification

1. `/clients` → search → CalendarPlus icon → `/appointments/new?clientId=X` at Step 2
2. Row click still navigates to `/clients/:id`
3. `/clients/:id` → CalendarPlus → same behavior
4. Full booking from Step 2 through confirm works
5. Back on specialist step → returns to clients page
6. Invalid clientId → falls back to Step 1
7. Run `/check` — no lint or type errors
