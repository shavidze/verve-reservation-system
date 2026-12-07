# DATE_TIME

## თარიღი და დრო - Asia/Tbilisi (UTC+4)

### ძირითადი წესი

**ყველა დრო Asia/Tbilisi ზონაში.** SQLite-ში UTC ინახება, UI-ზე Tbilisi ჩანს.

### Date Utilities

```typescript
// src/lib/utils/date.ts
const TIMEZONE = 'Asia/Tbilisi';

export function formatDateGe(date: Date | string): string {
  return new Date(date).toLocaleDateString('ka-GE', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatTimeGe(date: Date | string): string {
  return new Date(date).toLocaleTimeString('ka-GE', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTimeGe(date: Date | string): string {
  return `${formatDateGe(date)}, ${formatTimeGe(date)}`;
}

export function getTbilisiNow(): Date {
  return new Date();
}

export function getDayBounds(date: Date): { start: Date; end: Date } {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}
```

### სამუშაო საათები

```typescript
// Default: 10:00 - 20:00
const WORK_START_HOUR = 10;
const WORK_END_HOUR = 20;
const SLOT_INTERVAL_MINUTES = 30;
```

### UI-ში გამოყენება

```tsx
// თარიღის ჩვენება
<span>{formatDateGe(appointment.startTime)}</span>
// → "15 თებერვალი, 2026"

// დროის ჩვენება
<span>{formatTimeGe(appointment.startTime)}</span>
// → "14:30"

// სრული
<span>{formatDateTimeGe(appointment.startTime)}</span>
// → "15 თებერვალი, 2026, 14:30"
```

### SMS-ში გამოყენება

```typescript
// წინა დღის შეხსენება
`ხვალ, ${formatDateGe(date)}, ${formatTimeGe(date)}-ზე გელით`

// 2 საათის შეხსენება
`დღეს ${formatTimeGe(date)}-ზე გელით`
```

### თარიღის არჩევა UI-ზე — Calendar კომპონენტი

თარიღის არჩევისთვის **ყოველთვის** გამოიყენე `<Calendar>` კომპონენტი (`~/components/ui/Calendar`).
**არასოდეს** გამოიყენო `<input type="date">` — ბრაუზერის native picker ქართულს არ აჩვენებს და არ ჯდება დიზაინში.

```tsx
import { Calendar } from '~/components/ui/Calendar';

// სწორი ✅ — Calendar dropdown
<Calendar mode="single" selected={date} onSelect={setDate} />

// არასწორი ❌ — native date input
<input type="date" value={dateStr} onChange={...} />
<Input type="date" ... />
```

**Dropdown pattern** (იხ. AppointmentsPage):
```tsx
const [calendarOpen, setCalendarOpen] = useState(false);
const dropdownRef = useRef<HTMLDivElement>(null);

// outside click handler
useEffect(() => {
  function handleClickOutside(e: MouseEvent) {
    if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
      setCalendarOpen(false);
  }
  if (calendarOpen) {
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }
}, [calendarOpen]);

// render
<div className="relative" ref={dropdownRef}>
  <button onClick={() => setCalendarOpen(o => !o)}>
    {date ? formatDateShort(date) : 'თარიღი'}
  </button>
  {calendarOpen && (
    <div className="absolute top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
      <Calendar mode="single" selected={date} onSelect={(d) => { setDate(d); setCalendarOpen(false); }} />
    </div>
  )}
</div>
```

### Date string conversion

`toISOString().split('T')[0]`-ის ნაცვლად გამოიყენე `toInputDateValue()`:

```typescript
import { toInputDateValue } from '~/lib/utils/date';

// სწორი ✅
const dateStr = toInputDateValue(new Date());

// არასწორი ❌
const dateStr = new Date().toISOString().split('T')[0];
```

### არასწორი მაგალითი

```typescript
// არა - ზონის გარეშე
new Date().toLocaleDateString()

// არა - hardcoded format
`${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`

// არა - native date picker
<input type="date" />

// სწორი
formatDateGe(date)
<Calendar mode="single" ... />
```

## როდის გამოვიყენო?

როცა თარიღს ან დროს აფორმატებ, SMS-ის scheduledAt-ს ანგარიშობ, calendar-ს აწყობ, ან თარიღის არჩევის UI გჭირდება.
