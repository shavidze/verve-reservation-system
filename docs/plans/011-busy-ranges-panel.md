# 011 — Busy Ranges Panel + Quick-Pick

**Status**: In Progress
**Priority**: Medium
**Created**: 2026-05-13

## Context

`NewAppointmentPage` step 4 (datetime) უკვე აჩვენებს დაკავებულ slot-ებს TimePicker გრიდში წითლად, მაგრამ admin-ი ერთი შეხედვით ვერ ხედავს რა რეინჯებია დაკავებული (ვინ · რას · როდიდან-როდემდე). ხშირი workflow: "ბოლო ჯავშნის შემდეგ ჩამიწერე" — ხელით slot-ის ძებნა გრიდში ნელია.

## Approach

`datetime` ნაბიჯში, Calendar-ისა და TimePicker-ის შორის, ახალი `BusyRangesPanel` კომპონენტი:

- დღის busy რეინჯების სია (sorted by start)
- ყოველი row: specialist-ის ფერი მარცხნივ ბორდერად, `HH:MM — HH:MM   კლიენტი · სერვისი`
- "შემდეგი თავისუფალი" chip-ები — derived from `busy.end` values
- Chip-ის ფილტრი: `chip + totalDuration ≤ workEndHour` **და** არ კვეთს არცერთ busy range-ს; თუ თარიღი დღევანდელია, წარსული საათები გამოირიცხება
- Chip click: `setTime(chip)`, `setEndTimeTouched(false)` (existing useEffect auto-fill-ით აიყვანს end-ს)
- Empty state: "თავისუფალია მთელი დღე"
- Heading: დინამიური — "დაკავებული · დღეს" ან "დაკავებული · 15 მაი"

## Key Files

| File | Action |
|------|--------|
| `src/components/ui/BusyRangesPanel.tsx` | NEW — busy ranges list + quick-pick chips |
| `src/pages/NewAppointmentPage.tsx` | MOD — embed panel between Calendar and TimePicker; extend busy state to include clientName |

## Verification

- ცარიელი დღე → "თავისუფალია მთელი დღე" message
- რამდენიმე ჯავშნით — სია სწორი თანმიმდევრობით, chip-ები ვალიდურები
- დღევანდელი + სდრო წინ — წარსული chip-ი არ ჩანდეს
- chip click → start აყენდეს + end auto-fill-ით
- duration-ი rounds workEndHour-ის გადაცემით → chip-ი არ ჩანდეს
- chip-ი რომელიც next busy-ს კვეთს → არ ჩანდეს
