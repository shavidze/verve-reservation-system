---
paths:
  - "src/**/*.{ts,tsx}"
---

# Dates and times (Asia/Tbilisi)

- The backend stores and returns UTC; the backend often serialises it without a `Z`.
  Always go through `~/lib/utils/date`, which treats naive strings as UTC (`parseAsUtc`) and
  formats in `Asia/Tbilisi` (`TIMEZONE` in `~/lib/utils/constants`).
- Display: `formatDateGe` ("15 თებერვალი, 2026"), `formatTimeGe` ("14:30"), `formatDateTimeGe`,
  `formatDateShort`, `formatTimeDateCompact`.
- Form values: `toInputDateValue`, `toInputTimeValue`; convert back with `tbilisiInputToUtcIso(date, time)`
  and read server values with `tbilisiInputFromServer`. Never `toISOString().split('T')[0]`
  (wrong day near midnight).
- Never `toLocaleDateString()` without a time zone, hand-built `d/m/y` strings, or a fixed `+4` offset.
- Pick dates with the `<Calendar>` component (`~/components/ui/Calendar`, react-day-picker), usually in
  a dropdown or `Popover` (see `AppointmentsPage`). Do not add new `<input type="date">`: the native
  picker is not Georgian and does not match the design (a few older filters still use it).
- Working-hours defaults: `WORK_START_HOUR`, `WORK_END_HOUR`, `SLOT_INTERVAL_MINUTES` in
  `~/lib/utils/constants`; per-tenant values come from settings (`useSettings`).
