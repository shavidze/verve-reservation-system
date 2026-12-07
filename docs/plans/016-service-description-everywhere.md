# 016 — Service Description Everywhere

**Status:** Approved
**Priority:** Medium
**Created:** 2026-05-20
**Depends on:** PR #5 (plan 015 — day-calendar density) which introduces the `serviceLabel()` formatting convention.

---

## Product Goal

Admins maintain many same-name service variants (e.g. 16 entries named "მანიკური" differentiated only by description and price). Today, only the **name** is shown in the calendar list, the QuickInfoPopover, and the appointment detail page — making the variants indistinguishable at a glance. This plan extends the "name — description" convention introduced in plan #015 (PR #5) to every other admin surface where a single appointment's service is displayed.

---

## Context

After PR #5 lands, the day-calendar blocks already render `მანიკური — ერთ ფერში` via a `serviceLabel(svc)` helper. Three more surfaces still show just `svc.name`:

| Surface | File | Line | Where seen |
|---|---|---|---|
| QuickInfoPopover | `src/components/calendar/QuickInfoPopover.tsx` | 117 | Click on calendar event |
| List view | `src/components/calendar/CalendarView.tsx` | 16, ~230 | List mode of AppointmentsPage |
| Detail page | `src/pages/AppointmentDetailPage.tsx` | several | Click "რედაქტირება" or open from list |

Each of these reads `apt.service.name` (or similar) and needs to render the combined label instead.

---

## User Stories

### Primary
**As an admin opening the quick-info popover on a "მანიკური" appointment**, I want to see *which variant* (`ერთ ფერში` / `გამაგრება გელით` / `ფრენჩი` …) so I can confirm without opening the full detail page.

### Secondary
**As an admin scanning the list view** of a day with many appointments, I want each row to show the variant so two visually-identical rows for the same client are distinguishable.

### Out of scope
- Editing the appointment's service from the popover (already on detail page)
- Showing the **price** in these surfaces — appointments already store a per-service price snapshot; keep that on the detail/payment view to avoid clutter
- Calendar tile descriptions for `AppointmentDetailPage`'s appointment-edit modal service picker (separate scope)

---

## Acceptance Criteria

### Shared helper
- [ ] A single `serviceLabel(svc)` helper exported once (`src/lib/utils/serviceLabel.ts`) and imported by DayCalendar, QuickInfoPopover, CalendarView, AppointmentDetailPage
- [ ] Format: `description ? \`${name} — ${description}\` : name`
- [ ] Helper accepts `{ name: string; description?: string | null }` so callers with narrower types still work

### QuickInfoPopover
- [ ] Service row at line 116-118 renders `serviceLabel(appointment.service)` instead of bare `appointment.service.name`
- [ ] `truncate` and `title=` already in place; long combined labels still ellipsis-clip with the full string visible on hover
- [ ] `QuickInfoAppointment.service` interface extended with `description?: string | null`

### CalendarView (list)
- [ ] Each row at line ~230 renders `serviceLabel(apt.service)` instead of `apt.service.name`
- [ ] Row's `CalendarAppointment.service` interface extended with `description?: string | null`

### AppointmentDetailPage
- [ ] Top header service line renders `serviceLabel(appointment.service)`
- [ ] If multiple services on appointment (`appointment.services[]`), render `serviceLabel` for each line
- [ ] Edit modal's service picker uses the same label so the admin sees the description when reassigning

### DayCalendar (PR #5 alignment)
- [ ] After PR #5 merge, replace inline `serviceLabel` definition with the shared import from `src/lib/utils/serviceLabel.ts` — no behaviour change

---

## Approach

### One helper file
```ts
// src/lib/utils/serviceLabel.ts
export function serviceLabel(svc: { name: string; description?: string | null }): string {
  return svc.description ? `${svc.name} — ${svc.description}` : svc.name;
}
```

### Type widening
All four call sites have local-narrow `service` interfaces (just `name`, sometimes `duration`). Each gets `description?: string | null` added. Runtime data already carries it from the api.ts enrichment, only the types are lagging.

### No new strings, no new design tokens
The em-dash separator is the only new visual element — already established in PR #5.

---

## Key Files

### Create
| Path | Purpose |
|---|---|
| `src/lib/utils/serviceLabel.ts` | The shared helper |

### Modify
| Path | Purpose |
|---|---|
| `src/components/calendar/DayCalendar.tsx` | Replace inline helper with shared import |
| `src/components/calendar/QuickInfoPopover.tsx` | Use `serviceLabel`, extend service type |
| `src/components/calendar/CalendarView.tsx` | Use `serviceLabel`, extend service type |
| `src/pages/AppointmentDetailPage.tsx` | Use `serviceLabel` everywhere the service is rendered |

### No change
- Backend, API responses (description already returned)
- `src/lib/types.ts` `Service` interface (already has `description: string | null`)
- i18n (no new strings)

---

## Verification

### Manual
- [ ] Create an appointment for a manicure variant with a description ("ერთ ფერში")
- [ ] Calendar block shows `მანიკური — ერთ ფერში` (already in PR #5)
- [ ] Click → QuickInfoPopover service line shows `მანიკური — ერთ ფერში`
- [ ] Switch to list view → row shows `მანიკური — ერთ ფერში`
- [ ] Open detail page → header service line shows the same
- [ ] Edit modal service picker shows variant rows with descriptions
- [ ] Service without description (e.g. an old one without description filled in) still shows just the name — no trailing em-dash

### Code review
- [ ] `npx tsc --noEmit` clean
- [ ] `npx biome check src/` clean
- [ ] Grep `apt\.service\.name` across `src/` returns zero matches in display contexts after change (data references like `serviceMap` keep using `.name`)

---

## Risks

| Risk | Mitigation |
|---|---|
| Long combined label overflows the QuickInfoPopover service row | `truncate` + `title=` already in place; full string on hover |
| Multi-service appointments confuse the helper (multiple descriptions concatenated) | Helper is per-service; multi-service render maps over `appointment.services[]` calling `serviceLabel` per entry |
| AppointmentDetailPage edit-modal picker breaks due to wider label | Picker uses Select component with truncation; verify visually |

---

## Open Questions for PM
None — this is a mechanical extension of the convention already approved in PR #5.

---

## Out of scope (future work)
- Price inline on calendar/list (separate UX trade-off)
- Showing variant in SMS reminder templates (`SmsTemplateRenderer` — out of frontend scope)
- Combining same-name back into a grouped picker UX
