# 018 — Manual (Ad-hoc) Discounts

**Status:** Approved  
**Priority:** High  
**Created:** 2026-05-26

## Context

ბიზნესს უნდა გაატაროს ფასდაკლება ჯავშანზე **კოდის გარეშე**:
- სეზონური ფასდაკლება (25 დეკემბერი, შობა)
- VIP კლიენტი, მეგობრის ფასდაკლება
- შეცდომის შესწორება

3 ადგილას უნდა იყოს: ჯავშნის შექმნა, რედაქტირება, გადახდის მონიშვნა.

## Approach

### UI Component — `DiscountPicker`

ცალკე reusable კომპონენტი რომელიც ჩაერთვება სამივე ადგილას:

```
┌─ ფასდაკლება ───────────────────────────┐
│ ○ კოდით    ● ხელით   ○ უარი            │
├────────────────────────────────────────┤
│ ტიპი:  [ % ] [ ₾ ]                     │
│ მნიშვნელობა: [____] %                  │
│                                        │
│ მიზეზი (სურვილისამებრ):                │
│ [____________________________]         │
│ [შობა] [ახალი წელი] [VIP] [მეგობარი]   │
│ [აქცია] [დაბადების დღე] [სხვა]         │
│                                        │
│ ფასი: 280₾ → 210₾ (-70₾)              │
└────────────────────────────────────────┘
```

**Preset chip-ები** (one-click reason):
- შობა-ახალი წელი
- VIP კლიენტი
- მეგობარი / ნათესავი
- სეზონური აქცია
- დაბადების დღე
- კორპორაცია
- სხვა (იხსნება text field)

### 3 ადგილი

#### 1. NewAppointmentPage (confirm step)
- ახლანდელი "ფასდაკლების კოდი" input გადაკეთდეს `DiscountPicker`-ად
- 3 mode: კოდით / ხელით / უარი

#### 2. AppointmentDetailPage (edit mode)
- ახალი section: "ფასდაკლება"
- ჯავშნის სხვა ფილდების მსგავსად edit-able

#### 3. გადახდის მონიშვნა (PaymentPickerModal)
- inline `DiscountPicker` payment კონფირმაციამდე
- "ხელით 25% ფასდაკლება + გადახდილია" ერთიანი action

### Reports Page — ახალი sექცია

`/reports` გვერდზე ახალი card:

```
ფასდაკლებები (მთლიანი: 850₾)
├─ კოდით:     320₾ (4 ცალი)
└─ ხელით:     530₾ (7 ცალი)
   ├─ შობა: 280₾ (3)
   ├─ VIP: 150₾ (2)
   └─ სხვა: 100₾ (2)
```

### Types

```ts
// lib/types.ts
export interface ManualDiscount {
  type: 'Percentage' | 'Fixed';
  value: number;
  reason: string | null;
}

export type DiscountMode = 'none' | 'code' | 'manual';

// AppointmentDetail-ში დაემატება:
discountSource: 'Code' | 'Manual' | null;
discountReason: string | null;
discountType: 'Percentage' | 'Fixed' | null;
discountValue: number | null;
```

### API (frontend)

```ts
api.appointments.create({ ..., manualDiscount: {...} | null })
api.appointments.update(id, { ..., manualDiscount: {...} | null })
api.appointments.applyDiscount(id, { type, value, reason })  // POST /api/appointments/{id}/discount
api.appointments.removeDiscount(id)                          // DELETE /api/appointments/{id}/discount
api.reports.discounts({ startDate, endDate })                // GET /api/reports/discounts
```

### i18n — `ka.ts` დამატება

```ts
discount: {
  ...existing,
  manual: 'ხელით',
  manualDiscount: 'ხელით ფასდაკლება',
  modeNone: 'უარი',
  modeCode: 'კოდით',
  modeManual: 'ხელით',
  reason: 'მიზეზი',
  reasonOptional: 'მიზეზი (სურვილისამებრ)',
  reasonPlaceholder: 'მაგ. შობის ფასდაკლება',
  presetXmas: 'შობა-ახალი წელი',
  presetVip: 'VIP კლიენტი',
  presetFriend: 'მეგობარი',
  presetSeasonal: 'სეზონური აქცია',
  presetBirthday: 'დაბადების დღე',
  presetCorporate: 'კორპორაცია',
  presetOther: 'სხვა',
  source: 'წყარო',
  sourceCode: 'კოდით',
  sourceManual: 'ხელით',
  totalDiscounts: 'სულ ფასდაკლება',
  byReason: 'მიზეზების მიხედვით',
}
```

## Key Files

### Frontend (new)
- `components/ui/DiscountPicker.tsx` — reusable picker

### Frontend (modified)
- `pages/NewAppointmentPage.tsx` — confirm step → DiscountPicker
- `pages/AppointmentDetailPage.tsx` — discount section in edit mode
- `components/payments/PaymentPickerModal.tsx` (ან inline payment ui) — DiscountPicker integration
- `pages/ReportsPage.tsx` — discount analytics card
- `lib/api.ts` — appointments.applyDiscount, removeDiscount; reports.discounts
- `lib/types.ts` — ManualDiscount, DiscountMode, AppointmentDetail extension
- `i18n/ka.ts` — discount translations expansion

## Verification

1. `npx tsc --noEmit` — 0 errors
2. ახალი ჯავშანი: confirm step → ხელით 25% → ფასი იცვლება → დაჯავშნა
3. ჯავშნის რედაქტირება: discount section → შეცვალო ფასი → save
4. გადახდის მონიშვნა: payment modal → ხელით ფასდაკლება + paid → ერთად submit
5. Reports: ფასდაკლების სექცია მართებული breakdown-ით
6. ვერ გავატარო კოდი + ხელით ერთად (UI mode toggle ერთს ირჩევს)
7. preset chip-ი clicked → reason field-ში დაიწერება ტექსტი
