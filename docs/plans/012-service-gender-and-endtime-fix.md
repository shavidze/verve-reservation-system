# 012 — სქესის ფასები (ეპილაცია) + დასრულების დროის ფიქსი

**Status:** Approved (UI/UX iter v3, 10.0/10)
**Priority:** High
**Created:** 2026-05-16

## Context

ესთეტიკური კლინიკის admin panel-ისთვის ორი საკითხია:

1. **ეპილაცია**: ერთი სერვისი ვერ ფარავს ქალის და მამაკაცის სხვადასხვა ფასებს/ხანგრძლივობას. ფასების მართვა ეფექტური უნდა იყოს.
2. **დასრულების დროის bug**: მომხმარებელი ირჩევს start=15:30 / end=16:25, ჯავშნების კალენდარში end სხვა დროა. ფრონტი + ბექი EndTime-ს გადააწერს service duration-ით.

## Approach

### Issue 1: სქესის ფასები
- ბექზე `Gender` enum (`Unisex=0, Female=1, Male=2`) Service entity-ზე
- Migration default 0 (`Unisex`) — backward-compat
- ფრონტი: ახალი `SegmentedControl` reusable component (radiogroup/ARIA + roving tabindex), სერვისის ფორმაში სქესის selector, სიაში badge + filter, ჯავშნის flow-ში filter
- Unisex სერვისები ყოველთვის ჩანს filter-ის მიუხედავად

### Issue 2: EndTime authority
- ბექ: Create/Update — თუ `request.EndTime != null` → authoritative; თუ null → server computes `Start + Σduration`
- entity-ზე `IsEndTimeAuto` flag (default `true`; backfill: live rows = `true` if EndTime-Start matches Σduration, else `false`)
- ფრონტი: `endTimeTouched` flag მუშაობს — manual edit-ის შემდეგ start change არ ცვლის end-ს; "ავტო" badge + reset link

## Component design (final, 10/10)

### SegmentedControl (NEW)
- API: `{ value, onChange, options[{value,label,disabled?}], name, ariaLabel, size: 'sm'|'md', fullWidth? }`
- ARIA: `role="radiogroup"` + `aria-label`; per option `role="radio"` + `aria-checked`; roving tabindex (active=0, rest=-1)
- Keyboard: ←/→ wrap, Home/End, Space/Enter, Tab exits
- Focus: 2px outline `#8b6f5c` offset 2px; hover opacity 0.9; disabled cursor-not-allowed opacity 0.5
- Mobile: min 44×44 touch target; `overflow-x:auto` fallback

### სერვისის ფორმა
- Position: ფასის ქვემოთ
- Default: `unisex`
- Options: `უნისექს | ქალი | კაცი`
- Mobile <640px: stacked

### სერვისების სია
- Badges (WCAG AA verified):
  - ქალი: bg `rose-50` / text `rose-800` (8.59:1)
  - კაცი: bg `sky-50` / text `sky-800` (8.95:1)
  - უნისექს: არ აქვს badge
- Filter SegmentedControl size `sm`: `ყველა | უნისექს | ქალი | კაცი`
- Persistence: `localStorage["services.genderFilter"]`; invalid value → fallback "ყველა"

### ჯავშნის picker
- Top filter: `ყველა | ქალი | კაცი`
- **Unisex სერვისები ყოველთვის ჩანს** — filter-ის შემდეგ inline ჯგუფი `<h4>უნისექს</h4>`
- შერეული selection (ქალი+კაცი): დაშვებული (couple booking), warning helper "შერეული სქესი — გადაამოწმეთ" (couple flag deferred — out of scope this iteration)

### Time picker (end time)
- Auto badge: pill `bg #e8dfd5 / text #6b5544` ჩანს როცა `isEndTimeAuto === true`
- Reset link: "↻ ავტო" — hover #6b5544, focus 2px ring, disabled cursor-not-allowed when already auto
- Helper text:
  - Auto: "ავტომატურად გამოთვლილია სერვისების ხანგრძლივობიდან"
  - Manual: "ხელით დაყენებული. სხვაობა ავტოსგან: ±X წთ"
- ARIA: `aria-describedby="endtime-helper"`, `aria-invalid` on error

## Backend contract

### Service
- Entity: `Gender` (enum, default `Unisex`)
- DTO: `ServiceDto.Gender`, `CreateServiceRequest.Gender`, `UpdateServiceRequest.Gender`
- JSON wire format: `"unisex" | "female" | "male"` via `JsonStringEnumConverter`
- Validation: `IsInEnum()`

### Appointment EndTime
- Field: `IsEndTimeAuto` bool default `true`
- Create rule: `EndTime` provided in request → use as-is, set `IsEndTimeAuto=false`; null → `Start + Σduration`, `IsEndTimeAuto=true`
- Update rule (recompute matrix):

| trigger | IsEndTimeAuto (current) | action |
|---|---|---|
| services change | true | recompute EndTime |
| services change | false | keep EndTime |
| StartTime change | true | recompute EndTime |
| StartTime change | false | shift EndTime by same delta |
| EndTime in request | * | use as-is, flag→false |
| reset (auto=true in request) | * | recompute, flag→true |

## Migration

```sql
ALTER TABLE Service ADD Gender INT NOT NULL DEFAULT 0;
CREATE INDEX IX_Service_Gender ON Service(Gender);

ALTER TABLE Appointment ADD IsEndTimeAuto BIT NOT NULL DEFAULT 1;
UPDATE Appointment SET IsEndTimeAuto = CASE
  WHEN DATEDIFF(MINUTE, StartTime, EndTime) = (
    SELECT ISNULL(SUM(s.Duration), 0)
    FROM AppointmentService aps
    JOIN Service s ON s.Id = aps.ServiceId
    WHERE aps.AppointmentId = Appointment.Id
  ) THEN 1 ELSE 0 END;
```

## Key Files

### Backend (`tline-reservation-backend`)
- `src/TLineReservation.Domain/Enums/Gender.cs` — NEW
- `src/TLineReservation.Domain/Entities/Service.cs` — add `Gender`
- `src/TLineReservation.Domain/Entities/Appointment.cs` — add `IsEndTimeAuto`
- `src/TLineReservation.Application/DTOs/Services/ServiceDtos.cs` — DTOs + JsonStringEnumConverter
- `src/TLineReservation.Application/DTOs/Appointments/AppointmentDtos.cs` — `IsEndTimeAuto`
- `src/TLineReservation.Application/Services/AppointmentService.cs` — Create+Update EndTime authority logic
- `src/TLineReservation.Persistence/Migrations/` — new migration

### Frontend (`tline-reservation`)
- `src/components/ui/SegmentedControl.tsx` — NEW
- `src/lib/types.ts` — `Gender` type, `isEndTimeAuto`
- `src/lib/api.ts` / `api-client.ts` — wire new fields
- `src/pages/ServicesPage.tsx` — form selector, list badge + filter
- `src/pages/NewAppointmentPage.tsx` — picker filter, fix endTimeTouched semantics, helper text
- `src/pages/AppointmentDetailPage.tsx` — same fixes in edit modal
- `src/components/calendar/DayCalendar.tsx` — already shows endTime, no change needed
- `src/i18n/ka.ts` — new strings

## Out of scope (deferred to future iterations)
- Couple booking flag (`isCouple`)
- ETag/RowVersion concurrent edit handling
- Offline retry queue + `useOnlineStatus`
- ConfirmDialog component (use existing Modal where needed)
- Drag-resize keyboard alternative
- Working-hours validation
- Long doctorName truncation in toasts

## Verification

1. Create service with each gender option → badge renders correctly in list
2. Filter list by სქესი → only matching services + Unisex (when filter applied) shown
3. Create booking with start=15:30, manual end=16:25 → calendar shows 15:30–16:25 (NOT auto-calculated)
4. Edit booking, change start to 15:00, end stays 16:25 (manual preserved)
5. Reset link click → end recomputes to start + Σduration
6. Existing services (no gender) → render as Unisex, no badge
7. `npm run build` + `dotnet build` no errors
8. Type check + biome lint clean
