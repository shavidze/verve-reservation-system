# 017 — Discount Codes

**Status:** Completed  
**Priority:** High  
**Created:** 2026-05-25

## Context
სუპერადმინს სჭირდება ფასდაკლების კოდების გენერირება/მართვის ინსტრუმენტი. კლიენტი კოდს ჯავშნის დროს შეიყვანს, სისტემა ფასს ამცირებს.

## Approach
- Backend: `DiscountCode` + `AppointmentDiscount` entities, `IDiscountService`, `DiscountsController`
- Frontend: `DiscountsPage.tsx`, discount input in booking confirm step, Sidebar nav item

## Key Files
- `pages/DiscountsPage.tsx` (new)
- `pages/NewAppointmentPage.tsx` (confirm step + discount)
- `lib/api.ts` (api.discounts + api.appointments.create)
- `lib/types.ts` (DiscountCode, ValidateDiscountResponse)
- `i18n/ka.ts` (discount section)
- `App.tsx`, `Sidebar.tsx`

## Verification
1. SUPERADMIN → `/discounts` → კოდის შექმნა
2. ახალი ჯავშანი → confirm step → კოდი → ფასი იცვლება
3. ლიმიტამოწურული კოდი → validation error
