# 014 — Inline Payment Picker in Quick-Info Popover

**Status:** Approved
**Priority:** Medium
**Created:** 2026-05-19

---

## Product Goal

Reduce the post-completion payment-marking friction from **4 clicks + page navigation** to **2 clicks in place**, so admins close out a finished appointment in the same gesture as completing it.

---

## Context

**Current flow today** (as of 2026-05-19, after Phase 1A-Lean popover ship in plan #013):

1. Admin clicks "დასრულდა" on the QuickInfoPopover → status flips to COMPLETED → popover closes
2. Calendar tile shows a yellow dot 🟡 ("გადაუხდელი")
3. Admin clicks the appointment → AppointmentDetailPage loads
4. Admin clicks Cash or Card button → payment marked
5. Admin clicks ← back to calendar

That's **4 clicks + 1 page transition per appointment**. A typical clinic day has 10–15 completed appointments, so this adds up to 40–60 unnecessary actions and ~5 minutes of context switching.

The 🟡 yellow-dot indicator on the calendar tile is a band-aid — it acknowledges the gap but doesn't close it.

---

## User Stories

### Primary
**As an admin**, when I mark an appointment as completed, **I want to immediately pick a payment method (Cash / Card) without leaving the calendar**, so I can close out the visit in one motion while the client is still standing in front of me.

### Secondary
**As an admin**, when I'm not ready to mark payment yet (e.g. card terminal glitch, client wants split), **I want to skip the picker and mark payment later**, so the inline flow doesn't trap me.

### Out of scope (for this slice)
- **Partial / split payments** (Cash + Card on same appointment) — not supported by the backend `markPaid` API today. Defer to a separate scope decision if business actually needs it.
- **Editing payment** after it's been marked — already works via AppointmentDetailPage. The inline picker only handles the *initial* mark.
- **Refunds / reversals** — out of scope.
- **NoShow / Cancelled** trigger the picker — no, these don't generate revenue.

---

## Acceptance Criteria

### Happy path
- [ ] Admin clicks "დასრულდა" on the QuickInfoPopover
- [ ] If backend returns 422 (e.g. before start time) — popover stays open, toast shows the Georgian error message, **no payment picker appears**
- [ ] On 2xx, the action buttons row is replaced (in place, no popover close) with a payment picker:
  - Two primary buttons: **₾ ნაღდი** (Cash) and **💳 ბარათი** (Card), equal width
  - One tertiary link below: **"გადახდა მოგვიანებით"** (Pay later)
- [ ] Clicking ნაღდი or ბარათი:
  - Calls `api.payments.markPaid(id, 'Cash' | 'Card')`
  - On success: success toast "გადახდა მონიშნულია", popover closes, calendar refetches
  - On failure: error toast, picker stays visible for retry
- [ ] Clicking "გადახდა მოგვიანებით": popover closes without payment call (current yellow-dot behavior preserved)

### Edge cases
- [ ] Network failure during status update → no payment picker (current toast behavior)
- [ ] Network failure during payment mark → toast, picker stays for retry
- [ ] User clicks Cash, then quickly clicks Card before first request resolves → second click is disabled while pending
- [ ] User reopens popover on already-completed-but-unpaid appointment → payment picker shows directly (no need to "complete" again)
- [ ] Already-paid appointment → no picker, current paid-method display unchanged

### Visual / a11y
- [ ] Picker uses the existing ActionButton styling (success tone for Cash, neutral for Card — TBD by design)
- [ ] Buttons have visible focus rings (keyboard accessible)
- [ ] Loading state on the clicked button (spinner replaces icon)
- [ ] Picker is announced to screen readers when it appears (live region or focus management)

### State management
- [ ] No regressions to existing Complete / NoShow / Cancel / Delete flows
- [ ] Gender filter, calendar refetch, popover close-on-filter-change all unaffected

---

## Approach

### Component changes

**`QuickInfoPopover.tsx`** (main change):
- Add `view: 'actions' | 'payment'` local state (default `'actions'`)
- After `actions.complete` resolves successfully → set `view = 'payment'` instead of closing
- Conditional render:
  - `view === 'actions'` → current 3-button row
  - `view === 'payment'` → 2-button payment picker + skip link
- Reset `view` to `'actions'` when popover reopens (anchor change)
- Detect "completed but unpaid" on open → start in `'payment'` view directly

**`useAppointmentActions.ts`** (extend):
- Add a fourth action: `markPayment(method: 'Cash' | 'Card')`
- Wraps `api.payments.markPaid(id, method)` with same toast/error handling as existing actions
- Updates `pending` state for button disabling

**`onSuccess` callback** in popover:
- For `complete` action: don't immediately call `onClose()`. Instead, set `view = 'payment'`. The parent's `onMutate` still fires so calendar refetches.
- For `markPayment` action: call `onClose()` and `onMutate()` as today.
- For `noShow`, `cancel`: unchanged — close immediately.

### i18n additions

Add to `src/i18n/ka.ts` under `quickInfo`:
- `payNow: 'გადახდა'`
- `payCash: 'ნაღდი'`
- `payCard: 'ბარათი'`
- `payLater: 'გადახდა მოგვიანებით'`
- `paymentMarked: 'გადახდა მონიშნულია'`

### No backend changes

`POST /api/payments/mark-paid` already exists and handles `PaymentMethod` enum. Reused as-is.

---

## Key Files

### Modify
| Path | Purpose |
|---|---|
| `src/components/calendar/QuickInfoPopover.tsx` | Add view state, conditional render, completed-unpaid detection on open |
| `src/lib/hooks/useAppointmentActions.ts` | Add `markPayment` action with same error-handling shape |
| `src/i18n/ka.ts` | Georgian strings for payment picker |

### No change
- Backend (`PaymentsController`, `PaymentService`) — already supports the API call
- `CalendarView.tsx` — yellow-dot logic stays as fallback for "pay later"
- `AppointmentDetailPage.tsx` — full edit path unchanged

---

## Pseudocode

```tsx
// QuickInfoPopover state
const [view, setView] = useState<'actions' | 'payment'>(
  isCompleted && !appointment.paymentMethod ? 'payment' : 'actions'
);

const actions = useAppointmentActions(appointment.id, {
  onSuccess: (key) => {
    onMutate();
    if (key === 'complete') {
      setView('payment'); // don't close
    } else {
      onClose();
    }
  },
  onGone: () => { onMutate(); onClose(); },
});

// Render
{view === 'actions' && <ActionsRow />}
{view === 'payment' && (
  <PaymentRow
    onCash={() => actions.markPayment('Cash')}
    onCard={() => actions.markPayment('Card')}
    onLater={() => onClose()}
    disabled={actions.pending !== null}
  />
)}
```

---

## Verification

### Manual (after deploy)
1. Open day calendar at a time where you have a scheduled appointment whose start time has passed
2. Click the event → popover opens with actions
3. Click "დასრულდა"
4. Verify: actions row replaced with Cash / Card / "Pay later" — popover stays open
5. Click Cash → toast "გადახდა მონიშნულია", popover closes, calendar tile loses yellow dot, shows ₾ icon
6. Repeat with Card → 💳 icon
7. Repeat with "Pay later" → popover closes, yellow dot stays
8. Reopen popover on the unpaid-completed appointment → starts directly on payment picker (not actions)
9. On a future-start appointment, click "დასრულდა" → 422 toast appears, picker does NOT appear, popover stays on actions row

### Code review checklist
- [ ] No regression to NoShow / Cancel / Delete flows
- [ ] `pending` state properly disables buttons during in-flight requests
- [ ] Existing tests (if any) still pass
- [ ] Biome lint + tsc clean (`/check`)

---

## Risks

| Risk | Mitigation |
|---|---|
| 422 from Complete fires AFTER popover transitions to payment view → wrong state | `onSuccess` only triggers on success; error path goes through `catch` and never sets view. Verified by hook contract. |
| Race condition: user double-clicks Cash button | `disabled={actions.pending !== null}` already in hook |
| Already-paid appointment regression: picker shows when it shouldn't | Guard with `!appointment.paymentMethod` on initial view selection |
| Payment fails (network), user thinks it succeeded | Picker stays visible on error, toast shows error message — user retries |

---

## Open Questions for PM
None — straightforward UX consolidation, no API or schema changes.

---

## Out of scope (future work)
- Multi-service appointments where payment is per service
- Tip / tax line items
- Receipt printing / email
- Cash drawer integration
