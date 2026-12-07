# 007 - Appointment Edit & Change History

## Status: Completed
## Priority: High
## Created: 2026-02-17

## Context

Admins can only change time and payment when editing appointments. Need to:
1. Allow specialist and service changes from edit modal
2. Track all changes with history (who, when, what changed: old -> new)
3. Allow ADMIN role to edit (currently SUPERADMIN only)

## Approach

### Phase 1: Database
- `AppointmentHistory` table with BatchId grouping
- `GetAppointmentHistory` stored procedure

### Phase 2: Backend
- Entity, DTOs, Service layer change detection, Controller updates
- `[Authorize]` instead of `[Authorize(Roles = "SUPERADMIN")]` on PUT
- History endpoint: GET `{id}/history`

### Phase 3: Frontend
- Types + API for history
- Edit modal: specialist dropdown + service checkboxes
- History timeline component on detail page

## Key Files

### New
- `docs/database/scripts/tables/015_AppointmentHistory.sql` (Backend)
- `docs/database/scripts/stored-procedures/034_GetAppointmentHistory.sql` (Backend)
- `src/TLineReservation.Domain/Entities/AppointmentHistory.cs` (Backend)

### Modified
- Backend: DbContext, StoredProcedures, Appointment entity, AppointmentDtos, IAppointmentService, AppointmentService, AppointmentsController
- Frontend: types.ts, api.ts, AppointmentDetailPage.tsx, ka.ts

## Verification
1. Edit appointment -> change specialist/services -> save
2. History timeline shows who, when, what changed
3. Status changes also tracked in history
4. ADMIN can edit appointments
5. `dotnet build` — 0 errors
6. `npx tsc --noEmit` — 0 errors
