# 005 — SuperAdmin უფლებები + გადახდები + პროდუქტების მონიშვნა

## Status: Completed
## Priority: High
## Created: 2026-02-16

## Context

სამი პრობლემა:
1. SUPERADMIN და ADMIN-ს ერთნაირი წვდომა აქვთ — რედაქტირება/წაშლა შეზღუდული არ არის
2. გადახდების გვერდი რთულია — მხოლოდ სჭირდება მარტივად მონიშნოს ქეში/ბარათი
3. პროდუქტების მონიშვნა აკლია — ჯავშნის შექმნისას ადმინმა უნდა შეძლოს სერვისებზე პროდუქტების მიბმა

## Approach

### ნაწილი 1: როლზე დაფუძნებული წვდომა
- Backend: PUT/DELETE appointments → SUPERADMIN only, POST/PUT/DELETE services → SUPERADMIN only
- Frontend: Status change / edit / delete buttons hidden for ADMIN, payment buttons visible for all

### ნაწილი 2: გადახდების გვერდის გამარტივება
- Rewrite PaymentsPage: direct per-appointment cash/card buttons instead of batch checkboxes
- SuperAdmin can change already-paid payment methods

### ნაწილი 3: პროდუქტების მონიშვნა ჯავშნისას
- NewAppointmentPage Step 3: product picker under each selected service
- Step 5: show products in confirmation summary
- api.ts: send products array in appointments.create()

## Key Files

### Backend
- `Api/Controllers/AppointmentsController.cs` — PUT/DELETE → `[Authorize(Roles = "SUPERADMIN")]`
- `Api/Controllers/ServicesController.cs` — POST/PUT/DELETE → `[Authorize(Roles = "SUPERADMIN")]`

### Frontend
- `src/pages/AppointmentDetailPage.tsx` — isSuperAdmin checks for status changes
- `src/pages/ServicesPage.tsx` — isSuperAdmin checks for CRUD
- `src/pages/PaymentsPage.tsx` — full rewrite
- `src/pages/NewAppointmentPage.tsx` — product selection UI
- `src/lib/api.ts` — products in create payload

## Verification

1. Admin login → can create, cannot edit/delete appointments or manage services
2. SuperAdmin login → full access
3. Backend returns 403 for restricted endpoints with ADMIN role
4. Payments page → direct cash/card buttons, toast on success
5. New appointment → product selection → shows in summary → saves to backend
