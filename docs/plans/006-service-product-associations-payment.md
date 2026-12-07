# Plan 006: სერვის-სპეციალისტი, პროდუქტი-სერვისი ასოციაციები + გადახდის ტიპი

## Status: Completed
## Priority: High
## Created: 2026-02-17

## Context

4 პრობლემა გამოსწორდა:
1. სერვისი → სპეციალისტი — UI-დან მართვა (SpecialistService junction)
2. პროდუქტი → სერვისი — ახალი ServiceProduct junction ცხრილი
3. ჯავშნის პროდუქტების ფილტრაცია სერვისის მიხედვით
4. გადახდის ტიპის dropdown ჯავშნის რედაქტირებისას

## Approach

### Database
- ServiceProduct junction ცხრილი (composite PK)
- GetProductsByService stored procedure

### Backend
- ServiceProduct entity + nav props Service/Product-ზე
- DbContext configuration
- ServiceDtos: specialistIds, ProductDtos: serviceIds, AppointmentDtos: paymentMethod
- ServiceService: SpecialistIds load/sync (replace strategy)
- ProductService: ServiceIds load/sync (replace strategy)
- AppointmentService: PaymentMethod handling in update
- ServicesController: GET {id}/products endpoint

### Frontend
- types.ts: specialistIds, serviceIds
- api-client.ts: Backend DTO fields
- api.ts: payloads with specialistIds, serviceIds, paymentMethod
- ServicesPage: specialist checkbox group in modal + badges on cards
- ProductsPage: service checkbox group in modal + badges on cards
- NewAppointmentPage: products filtered by service association
- AppointmentDetailPage: payment dropdown in edit modal, accessible for all roles

## Key Files

### New
- `docs/database/scripts/tables/014_ServiceProduct.sql`
- `docs/database/scripts/stored-procedures/033_GetProductsByService.sql`
- `Domain/Entities/ServiceProduct.cs`

### Modified (Backend)
- `Domain/Entities/Service.cs` — nav props
- `Domain/Entities/Product.cs` — nav prop
- `Persistence/TLineReservationDbContext.cs` — DbSet + config
- `Application/DTOs/Services/ServiceDtos.cs`
- `Application/DTOs/Products/ProductDtos.cs`
- `Application/DTOs/Appointments/AppointmentDtos.cs`
- `Application/Services/ServiceService.cs`
- `Application/Services/ProductService.cs`
- `Application/Services/AppointmentService.cs`
- `Api/Controllers/ServicesController.cs`

### Modified (Frontend)
- `src/lib/types.ts`
- `src/lib/api-client.ts`
- `src/lib/api.ts`
- `src/pages/ServicesPage.tsx`
- `src/pages/ProductsPage.tsx`
- `src/pages/NewAppointmentPage.tsx`
- `src/pages/AppointmentDetailPage.tsx`

## Verification

1. სერვისის შექმნა → სპეციალისტ(ებ)ის მონიშვნა → შენახვა → რედაქტირებისას ჩანს
2. პროდუქტის შექმნა → სერვის(ებ)ის მონიშვნა → შენახვა → რედაქტირებისას ჩანს
3. ჯავშნის შექმნა → სერვისის არჩევა → მხოლოდ ამ სერვისის პროდუქტები ჩანს
4. ჯავშნის რედაქტირება → გადახდის ტიპის dropdown → შენახვა
5. `dotnet build` — 0 errors
6. `npx tsc --noEmit` — 0 errors
