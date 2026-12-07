# 004 - Multi-User System, Specialists, Products/Inventory, Reports

- **Status**: Completed
- **Priority**: High
- **Created**: 2026-02-16

## Context

TLine Reservation is currently a single-user admin tool with no authentication. The clinic needs multi-user roles, specialist management, product/inventory tracking, enhanced appointments with multiple services, payment tracking, and reports.

## Approach

10-phase implementation:
1. SQL Scripts (tables, seeds, SPs)
2. Backend Auth (JWT + BCrypt)
3. Backend Specialists + Multi-Service Appointments
4. Backend Products + Stock
5. Backend Payments
6. Backend Reports
7. Frontend Auth
8. Frontend Booking Rewrite
9. Frontend Products, Payments & Reports
10. Frontend Updated Views

## Key Files

### Backend (new)
- Domain/Entities: User, Specialist, Product, AppointmentService, AppointmentServiceProduct
- Domain/Enums: UserRole, PaymentMethod
- Application/Services: AuthService, SpecialistService, ProductService, PaymentService, ReportService
- Api/Controllers: AuthController, SpecialistsController, ProductsController, PaymentsController, ReportsController
- SQL scripts in docs/database/scripts/

### Frontend (new)
- src/app/login/page.tsx
- src/app/products/page.tsx
- src/app/payments/page.tsx
- src/app/reports/page.tsx
- src/components/auth/AuthProvider.tsx
- src/middleware.ts

### Modified
- Appointment entity + DTOs + service
- CalendarView, appointment pages
- Sidebar, MobileNav (role-conditional nav)
- i18n/ka.ts, lib/types.ts, lib/api-client.ts

## Verification

1. Login as admin/superadmin with correct access levels
2. Create appointment: specialist → multi-select services → datetime
3. Product stock decreases on appointment completion
4. Single and batch payment marking
5. Reports with date range, specialist, payment method filters
