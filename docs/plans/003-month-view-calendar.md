# Plan: Replace Day-View Calendar with Month-View Calendar

## Status: Completed
## Priority: High
## Created: 2026-02-16

## Context

The current TLine calendar (`src/components/calendar/CalendarView.tsx`) shows a simple day-view list with prev/next day arrows. The user wants a month-view calendar grid where you can see the whole month and click on days to view appointments.

## Approach

### 1. Update API Route - Add Date Range Support
**File:** `src/app/api/appointments/route.ts`

Add `startDate` + `endDate` query params to fetch a month's worth of appointments in one call.

### 2. Rewrite CalendarView Component
**File:** `src/components/calendar/CalendarView.tsx`

Replace the day-view list with:
- **Desktop (lg+):** Side-by-side layout - left: month grid, right: day appointments
- **Mobile:** Stacked layout - top: month calendar, bottom: day appointments
- Month grid via `react-day-picker` v9 with Georgian locale
- Dot indicators under days that have appointments
- Click day to see its appointments
- Today button + New Appointment button

### 3. Add Calendar Theme CSS
**File:** `src/app/globals.css`

Override react-day-picker styles with TLine theme colors and add appointment dot indicators.

## Key Files

| File | Action |
|------|--------|
| `src/components/calendar/CalendarView.tsx` | Rewrite |
| `src/app/api/appointments/route.ts` | Modify (add startDate/endDate) |
| `src/app/globals.css` | Add rdp theme overrides |

## Verification
1. `npm run dev` - start the dev server
2. Open `http://localhost:3000` - should see month calendar
3. Verify Georgian month/weekday names display correctly
4. Click on a day with appointments - list should appear
5. Navigate months with arrows
6. Click "Today" - should jump to current date
7. Dots should appear under days with appointments
8. Test mobile layout (responsive stacking)
