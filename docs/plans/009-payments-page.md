# 009 - Payments Page (Reports → Payments Refactor)

- **Status**: Completed
- **Priority**: High
- **Created**: 2026-02-19

## Context

ReportsPage ვერ ასრულებს პრაქტიკულ საჭიროებებს. საჭიროა გადახდების გვერდი: 3 ტაბი (გადახდები, გადაუხდელი, ანალიტიკა).

## Approach

PaymentsPage 3 ტაბით. ანალიტიკა ტაბს 4 sub-tab. Route `/reports` → `/payments`.

## Key Files

### Create
- `src/pages/PaymentsPage.tsx`
- `src/components/payments/PaidTransactionsList.tsx`
- `src/components/payments/UnpaidList.tsx`
- `src/components/payments/AnalyticsTab.tsx`
- `src/components/payments/TopClientsSection.tsx`
- `src/components/payments/PassiveClientsSection.tsx`
- `src/components/payments/PopularProceduresSection.tsx`
- `src/components/payments/SpecialistPerformanceSection.tsx`
- `src/components/ui/SummaryCard.tsx`
- `src/components/ui/PeriodSelector.tsx`

### Modify
- `src/lib/api.ts`
- `src/App.tsx`
- `src/components/layout/Sidebar.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/i18n/ka.ts`

### Delete
- `src/pages/ReportsPage.tsx`

## Verification

- `npx tsc --noEmit`
- `npx biome check src/`
