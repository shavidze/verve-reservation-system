# 015 — Short Appointment Card Layout

**Status:** Approved
**Priority:** Medium
**Created:** 2026-05-20

---

## Product Goal

A short-duration appointment (5–15 min, e.g. quick eyebrow shaping or a nail repair) must be **identifiable at a glance** on the day calendar without truncating text into visual garbage, while preserving the visual time fidelity of taller blocks. The current behaviour clips two lines of text inside a 32 px tall box — the cropped Georgian glyphs look like a rendering bug.

---

## Context

Today (`src/components/calendar/DayCalendar.tsx:233-264`) every appointment block renders:

```
[ Client first + last (text-13, ~16px line) ]
[ Service name     (text-12, ~16px line) ]
[ Time (only if height >= 52)             ]
```

Container has `px-2 py-2` (16 px vertical padding) + 2 text lines = **~48 px of content minimum**. The block height is `Math.max(32, height)`. For a 5-minute appointment the natural pixel height is `5 × (96 / 60) = 8 px`, bumped to the 32 px floor. The content needs 48 px but the box gives 32 px and clips with `overflow-hidden` → bottom half of the second line is sliced through the middle of the glyphs. That is the screenshot reported.

Three real-world cases the layout must cover:
1. **Tiny (5–10 min)** — touch-up, polish removal, single nail repair, ear hair etc.
2. **Short (15–25 min)** — standard manicure, lip wax, short consult.
3. **Normal (30+ min)** — most procedures already render fine.

---

## User Stories

### Primary
**As an admin scanning the day calendar**, I want short appointments to show *enough* information to tell whose visit it is without having to click, so I can plan and triage without a back-and-forth between the grid and detail views.

### Secondary
**As an admin**, when the block is too small to fit useful text, I want a single clean line (client first name or initials) instead of clipped/garbled text, because clipped Georgian glyphs look like a bug, not a design choice.

### Out of scope
- Changing `HOUR_HEIGHT` (96 px/hour) — would affect all sizes and re-test the full calendar
- Resizable / draggable blocks
- Stacking multiple short appointments side-by-side beyond what the current `widthPct` layout already does
- Tooltips/popovers — already exist (QuickInfoPopover). This plan does not touch click-to-popover behaviour.

---

## Acceptance Criteria

### Adaptive content based on actual block height

| Block height | Content shown | Notes |
|---|---|---|
| **< 22 px** | empty block (only background + left stripe) | Block is too narrow even for one glyph; full info still accessible by clicking |
| **22 – 32 px** | One single line: **client first name** truncated | No padding inflation; 1-line height = ~14 px + 4 px padding = fits in 22 px |
| **32 – 50 px** | One line: **client full name** truncated | Single line of 13 px text + tighter padding |
| **50 – 70 px** | Two lines: **client full name + service name** | Current visual, but only when block actually has the room |
| **>= 70 px** | Two lines + **time row at bottom** (`12:00–13:00`) | Current threshold was 52, raised to 70 because time row needs another 14 px |

### Visual fidelity
- [ ] Block height continues to reflect the appointment's duration (no "bump to 48 px minimum" for short appointments — that would lie about timing)
- [ ] Left specialist colour stripe is preserved at every height — 4 px wide minimum
- [ ] Status background tint (white / red-50 / green-50) preserved
- [ ] Cancelled strike-through still legible (when name shown)
- [ ] Hover ring + focus ring continue to work
- [ ] No layout shift when transitioning between height bands due to status change

### Padding
- [ ] For blocks < 50 px the inner padding drops from `py-2` (8 px) to `py-1` (4 px) and the font size of the first line drops by 1 px to fit cleanly
- [ ] For blocks ≥ 50 px keep the current `py-2` for breathing room

### Tooltip / title attribute
- [ ] Every block has a `title` attribute (or the `<button>` itself does) with `"{client name} · {service name} · {start–end}"` so hovering reveals full info even when the visible text is truncated. This is independent of QuickInfoPopover.

---

## Approach

### Single source of truth: a derived "density" prop

Compute a single string from the block height inside the render loop and switch on it. No magic numbers scattered through JSX.

```ts
type Density = 'empty' | 'name-only-short' | 'name-only' | 'name-service' | 'name-service-time';

function densityFor(blockHeight: number): Density {
  if (blockHeight < 22) return 'empty';
  if (blockHeight < 32) return 'name-only-short';
  if (blockHeight < 50) return 'name-only';
  if (blockHeight < 70) return 'name-service';
  return 'name-service-time';
}
```

### Block height
Keep `Math.max(22, height)` (was 32). Drops the floor to 22 px so a 10-min appointment is clearly visually smaller than a 30-min one, but is still wide enough for a single-line first name.

### Padding
- `name-only-short`: `px-2 py-0.5`
- everything else: `px-2 py-1.5` (was `py-2`, slightly tighter to fit the band thresholds above)

### Tailwind tokens
Use existing `text-[11px]`, `text-[12px]`, `text-[13px]` literals already in the file. No new design tokens.

---

## Key Files

### Modify
| Path | Purpose |
|---|---|
| `src/components/calendar/DayCalendar.tsx` | Update block height floor (32 → 22), introduce `densityFor`, branch the inner content based on density, update padding, add `title` attribute on the button |

### No change
- `QuickInfoPopover.tsx` — popover already shows full info on click, untouched
- `CalendarView.tsx` — list view, not affected by block height
- Backend, types, i18n — no changes

---

## Pseudocode

```tsx
const density = densityFor(Math.max(22, height));

return (
  <button
    title={`${clientName} · ${apt.service.name} · ${formatTimeGe(apt.startTime)}–${formatTimeGe(apt.endTime)}`}
    style={{ height: Math.max(22, height), ... }}
    className="..."
  >
    {density === 'empty' && null}

    {density === 'name-only-short' && (
      <div className="px-2 py-0.5 text-[12px] leading-tight truncate">
        {firstNameOnly}
      </div>
    )}

    {density === 'name-only' && (
      <div className="px-2 py-1.5 text-[13px] font-medium leading-tight truncate">
        {fullName}
      </div>
    )}

    {density === 'name-service' && (
      <div className="px-2 py-1.5 flex flex-col h-full justify-center">
        <p className="text-[13px] font-medium truncate">{fullName}</p>
        <p className="text-[12px] text-gray-500 truncate">{apt.service.name}</p>
      </div>
    )}

    {density === 'name-service-time' && (
      <div className="px-2 py-1.5 flex flex-col h-full">
        <p className="text-[13px] font-medium truncate">{fullName}</p>
        <p className="text-[12px] text-gray-500 truncate">{apt.service.name}</p>
        <p className="text-[10px] text-gray-400 mt-auto tabular-nums">
          {formatTimeGe(apt.startTime)}–{formatTimeGe(apt.endTime)}
        </p>
      </div>
    )}
  </button>
);
```

---

## Verification

### Manual
- [ ] Create an appointment with duration 5 min → block ≈ 8 px → after `Math.max(22, ...)` shows as 22 px → first name only, no clipping
- [ ] 15 min duration → block 24 px → first name only
- [ ] 25 min → block 40 px → full name, single line
- [ ] 45 min → block 72 px → name + service + time
- [ ] 60 min → block 96 px → name + service + time, breathing room
- [ ] Cancelled 10-min appointment → first name with line-through still readable
- [ ] Hover the 5-min block → browser tooltip shows full `client · service · time`
- [ ] Focus the 5-min block with Tab key → focus ring visible
- [ ] Two overlapping short events render side-by-side without clipping each other

### Visual regression
- [ ] Normal-length appointments (60 min) look identical to before — same text, time row position
- [ ] Specialist colour stripe visible at every height
- [ ] Status background tint still applies

### Code review checklist
- [ ] No TS errors (`npx tsc --noEmit`)
- [ ] Biome clean
- [ ] Tester agent regression review

---

## Risks

| Risk | Mitigation |
|---|---|
| `text-[12px] leading-tight` still doesn't fit Georgian descenders in 22 px → glyph clipping returns | If verification fails, raise floor to 24 px and re-test. Accept a tiny loss of time fidelity over visual garbage. |
| Two short appointments stacked side-by-side become unreadable | Existing `widthPct` math handles this; visible text was already minimal. No regression vs today. |
| Cancelled strike-through line clips with `truncate` in name-only mode | Verify; if hairline mis-aligns, use `text-decoration-thickness` or fall back to crossed-out grey background. |

---

## Open Questions for PM
None — all height bands and content choices are calibrated against the typical clinic procedure mix described earlier.

---

## Out of scope (future work)
- Per-specialist column width adjustments
- Drag-to-resize blocks
- Multi-day timeline view
