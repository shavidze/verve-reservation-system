# 013 — Scheduler Quick-Info Popover + Day Calendar Polish (Phase 1A-Lean)

**Status:** Approved (multi-agent critique: Architect 8 / Developer 7.5 / Tester 8)
**Priority:** High
**Created:** 2026-05-16

## Context

ადმინი ჯავშანზე click-ით ხდის გადასვლა ცალკე გვერდზე ნებისმიერი status action-ისთვის (complete / no-show / cancel). ეს ძალიან ნელია — დღეში 20+ ჯავშნის სტატუსების შესაცვლელად 40+ ნავიგაცია. Day calendar-ის ვიზუალური hierarchy-ც ცუდია — block-ები პატარაა, ტექსტი იჭრება, specialist color და status color ერთმანეთს ეჯიბრება.

ეს არის Calendar UX redesign-ის **Phase 1A-Lean** — ყველაზე მნიშვნელოვანი user-visible slice. Syncfusion-ის Enterprise Scheduler-ის "Quick info popover" pattern-ის მიხედვით.

## Approach

5 component/file slice რომელიც ერთად აწვდის biggest UX win-ს:

1. **`Popover` primitive** (`src/components/ui/Popover.tsx`) — Floating UI-ზე დაფუძნებული, reusable non-modal popover ESC + outside-click dismiss + focus return ფუნქციით.

2. **`useAppointmentActions(id)` hook** (`src/lib/hooks/useAppointmentActions.ts`) — status mutation logic with single-pending-action discipline, toast handling, and 404/409 detection. გამოიყენებს QuickInfoPopover. AppointmentDetailPage-ის migration → follow-up commit (page-ის existing flow კარგად მუშაობს, scope discipline-ით ვტოვებ ცალკე).

3. **`QuickInfoPopover`** (`src/components/calendar/QuickInfoPopover.tsx`) — Day calendar-ში event-ზე click-ით ხსნის popover-ს ჯავშნის სრული summary-ით + inline action ღილაკები.

4. **DayCalendar visual polish** — HOUR_HEIGHT 80→96, padding 8, larger fonts, hover ring, specialist=LEFT STRIPE / status=BG TINT decoupling, memoized layout.

5. **AppointmentsPage glue** — singleton popover state, close-on-filter-change to prevent anchor staleness, refetch trigger.

## Scope decisions (Product Owner)

**Ship NOW (Phase 1A-Lean):**
- Popover primitive
- useAppointmentActions extraction
- QuickInfoPopover with role-gated actions
- DayCalendar visual overhaul
- AppointmentsPage integration

**Defer (follow-up commits, in priority order):**
- **Phase 1A-rest:** SchedulerToolbar rewrite (today/prev/next/view switcher), URL query schema typed module, AgendaList for mobile <640
- **Phase 1B:** QuickCreatePopover (empty cell click → inline create), shared hooks extraction from NewAppointmentPage (useClientSearch, ServicePicker, useCreateAppointment), click-vs-drag threshold
- **Phase 2:** Week view, Timeline view, Mini-calendar sidebar
- **Phase 3:** Agenda view, keyboard shortcuts, optimistic updates

## Component contracts

### Popover (NEW)
```ts
interface PopoverProps {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  placement?: 'top' | 'right' | 'bottom' | 'left' | 'auto';
  offset?: number;
  strategy?: 'absolute' | 'fixed';
  children: ReactNode;
  className?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  ariaLabel: string;
}
```
- `@floating-ui/react`: `useFloating`, `autoUpdate`, `flip`, `shift`, `offset`, `FloatingPortal`, `FloatingFocusManager` (modal: false), `useDismiss`, `useRole`
- `strategy='fixed'` default (works inside scroll containers like DayCalendar)
- ESC closes; outside-click closes; focus returns to anchor on close

### useAppointmentActions (NEW)
```ts
type ActionKey = 'complete' | 'noShow' | 'cancel' | 'delete';

interface AppointmentActions {
  complete: () => Promise<void>;
  noShow: () => Promise<void>;
  cancel: () => Promise<void>;
  delete: () => Promise<void>;
  pending: ActionKey | null;
}

function useAppointmentActions(
  id: number | string,
  options: { onSuccess?: () => void; onError?: (err: unknown) => void }
): AppointmentActions;
```
- ერთი `pending` state — ნებისმიერი action-ის დროს ყველა ღილაკი disabled
- Errors → ნაგულისხმევი behavior: toast + onError callback
- 404 (`appointment gone`) → toast "ჯავშანი აღარ არსებობს" + onSuccess (parent refetches/closes)

### QuickInfoPopover (NEW)
```ts
interface QuickInfoPopoverProps {
  appointment: AppointmentWithRelations | null;
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  onMutate: () => void;
}
```
- Content (top → bottom):
  - კლიენტი (full name, bold)
  - სერვისები (truncated list, title attr)
  - დრო (start–end) + total duration
  - სპეციალისტი (color dot + name)
  - სტატუსი badge
  - გადახდა indicator (paid/unpaid + method)
  - შენიშვნა (line-clamp-2, თუ არსებობს)
- Actions (role-gated):
  - `[რედაქტირება]` → `navigate(/appointments/${id})` (ABT/SUPERABMIN)
  - `[დასრულდა]` (ADMIN+)
  - `[არ გამოცხ.]` (ADMIN+)
  - `[გაუქმება]` (ADMIN+, destructive → ConfirmDialog)
  - `[წაშლა]` (SUPERADMIN only, destructive → ConfirmDialog)
  - `[ვრცლად →]` link → detail page
- Behavior:
  - Pending: ყველა action ღილაკი disabled; clicked-one spinner
  - 404/409 → toast + onMutate() → parent closes popover + refetches
  - Success → toast + onMutate()
- Width: ~320px; max-height: 80vh

### DayCalendar polish
- `HOUR_HEIGHT`: 80 → 96
- Block: `min-h-[32px]`, `p-2` (was p-1), `rounded-md`
- Title: `text-[13px] font-medium`, service: `text-xs text-gray-500`
- Hover: `hover:ring-2 hover:ring-primary-300 cursor-pointer`
- Specialist color = LEFT STRIPE (4px solid border-l)
- Status = BACKGROUND TINT:
  - scheduled: `bg-white`
  - completed: `bg-green-50`
  - cancelled: `bg-gray-50 opacity-55 line-through`
  - noShow: `bg-red-50`
- `onEventClick(appointment, anchorEl)` callback — replaces `<Link>`
- Memoized layout: `useMemo(() => layoutColumn(appointments, startHour), [appointmentsKey, startHour])` where `appointmentsKey = appointments.map(a => `${a.id}:${a.updatedAt ?? ''}`).join('|')`
- Empty state: "ამ დღეს ჯავშნები არ არის"

### AppointmentsPage integration
- Singleton popover state:
  ```ts
  const [popover, setPopover] = useState<{
    appointment: AppointmentWithRelations;
    anchorEl: HTMLElement;
  } | null>(null);
  ```
- `onEventClick = useCallback((apt, el) => setPopover({ appointment: apt, anchorEl: el }))`
- Close on date/specialist/status filter change (prevents anchor staleness)
- Close on `onMutate` callback → trigger `loadAppointments()` refetch

## Permission matrix

| Action | ADMIN | SUPERADMIN |
|---|---|---|
| ვრცლად (navigate to detail) | ✓ | ✓ |
| რედაქტირება | ✓ | ✓ |
| დასრულდა | ✓ | ✓ |
| არ გამოცხ. | ✓ | ✓ |
| გაუქმება | ✓ | ✓ |
| წაშლა | ✗ | ✓ |
| გადახდის ცვლილება | — | only on detail page |

Action ღილაკები **იმალება** (არა disabled) თუ user-ს არ აქვს უფლება.

## Georgian copy (final)

| element | ka |
|---|---|
| popover aria-label | ჯავშნის ინფორმაცია |
| client label | კლიენტი |
| services label | სერვისები |
| time label | დრო |
| specialist label | სპეციალისტი |
| status label | სტატუსი |
| payment label | გადახდა |
| notes label | შენიშვნა |
| edit action | რედაქტირება |
| complete action | დასრულდა |
| no-show action | არ გამოცხადდა |
| cancel action | გაუქმება |
| delete action | წაშლა |
| details link | ვრცლად |
| confirm cancel title | ჯავშნის გაუქმება |
| confirm cancel body | ნამდვილად გსურთ ჯავშნის გაუქმება? |
| confirm delete title | ჯავშნის წაშლა |
| confirm delete body | წაშლა შეუქცევადია. ნამდვილად გსურთ? |
| toast success | შენახულია |
| toast 404 | ჯავშანი აღარ არსებობს |
| toast 409 | ჯავშანი სხვამ შეცვალა, განახლდა |
| toast error | შეცდომა მოხდა |
| empty day | ამ დღეს ჯავშნები არ არის |

## Key Files

**NEW:**
- `src/components/ui/Popover.tsx`
- `src/components/calendar/QuickInfoPopover.tsx`
- `src/lib/hooks/useAppointmentActions.ts`

**Modified:**
- `src/components/calendar/DayCalendar.tsx` — HOUR_HEIGHT, styles, onEventClick, memo
- `src/pages/AppointmentsPage.tsx` — singleton popover state, close-on-filter
- `src/i18n/ka.ts` — popover copy
- `package.json` — `@floating-ui/react`

**Deferred (follow-up commit):**
- `src/pages/AppointmentDetailPage.tsx` — adopt `useAppointmentActions` hook (existing flow works; deferred to avoid scope creep)

## MUST-FIX (from critic v2 round, addressed in this scope)

| MUST-FIX | Solution |
|---|---|
| Popover anchor staleness | Close popover on date/filter change; `onMutate` closes before refetch |
| WCAG AA on tints | bg-{color}-50 + text-gray-900 — verify before commit |
| Disable all action buttons during pending | `disabled={pending !== null}` on every action ღილაკი |
| Focus return after action | FloatingFocusManager handles; fallback if anchor unmounts → close popover |
| Layout memo key stable | `appointments.map(a => id:updatedAt).join('|')` |
| Single source of truth for actions | useAppointmentActions hook |
| Permission matrix explicit | Actions hide (not disable) when no permission |

## Deferred MUST-FIX (follow-up commits)

| MUST-FIX | Phase |
|---|---|
| URL query schema typed module | Phase 1A-rest |
| Tbilisi TZ helpers consolidation | Phase 1A-rest (existing date.ts works for now) |
| SchedulerToolbar decomposition | Phase 1A-rest |
| AgendaList for mobile <640 | Phase 1A-rest |
| AbortController for stale-fetch race | Cleanup PR |
| Click-vs-drag threshold | Phase 1B (when QuickCreate ships) |
| QuickCreatePopover | Phase 1B |
| Week / Timeline / Month views | Phase 2/3 |

## Verification

1. Click event in day calendar → popover opens at correct position
2. Click status action → button shows spinner, others disabled, popover updates after response
3. Cancel action → ConfirmDialog → confirm → status changes, popover refetches/closes
4. Delete action visible only to SUPERADMIN
5. Change date filter while popover open → popover closes
6. 404 (deleted by other user) → toast + close + refetch
7. ADMIN user does NOT see "წაშლა" button
8. DayCalendar block: bigger, hover ring works, specialist stripe + status tint both visible
9. Cancelled appointment: strikethrough + opacity, still WCAG AA readable
10. Empty day → "ამ დღეს ჯავშნები არ არის" message
11. AppointmentDetailPage actions still work (uses same hook)
12. `npm run build` clean
13. `tsc --noEmit` clean
14. Biome on touched files clean

## Out-of-scope confirmation (no scope creep allowed)

- ❌ URL query schema rewrite — defer
- ❌ Mobile AgendaList — defer
- ❌ SchedulerToolbar — defer
- ❌ QuickCreatePopover — Phase 1B
- ❌ View switcher — Phase 2
- ❌ Mini-calendar sidebar — Phase 3
- ❌ Optimistic UI — Phase 1B
- ❌ TanStack Query / cache layer — defer
- ❌ Recurring events — Phase 4+
- ❌ External calendar sync — never

ეს scope სრულად მიღწევადია 1 commit-ში, აქცევს მაქსიმალურ user-visible value-ს, და მკაცრად ერიდება საფრთხეებს რომელიც critic-ებმა v1-ში დაინახეს.
