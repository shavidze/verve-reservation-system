# CalendarView

**File:** `~/components/calendar/CalendarView.tsx`

Day-view calendar with date navigation and appointment list.

## Structure

1. **Date nav:** `< [Date] > [Today]` + "New Appointment" button
2. **Appointment list:** Time | Color bar | Client name + Service | Duration + Status badge

## Color Bars (by status)

| Status | Color |
|--------|-------|
| SCHEDULED | `bg-blue-400` |
| COMPLETED | `bg-green-400` |
| CANCELLED | `bg-gray-300` |
| NO_SHOW | `bg-red-400` |
