import { TIMEZONE } from './constants';

const KA_MONTHS_LONG = [
  'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
  'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი',
];

const KA_MONTHS_SHORT = [
  'იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ',
  'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ',
];

// Backend serializes UTC DateTimes without 'Z' (Kind=Unspecified after EF round-trip).
// Treat any naïve ISO string as UTC so display in Asia/Tbilisi shows the correct wall time.
// Date objects pass through unchanged (already a precise moment).
export function parseAsUtc(input: Date | string): Date {
  if (input instanceof Date) return input;
  return /[zZ]|[+-]\d{2}:?\d{2}$/.test(input) ? new Date(input) : new Date(`${input}Z`);
}

// Extract date/time parts in Asia/Tbilisi regardless of browser locale support.
function tbilisiParts(date: Date | string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(parseAsUtc(date));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    year: get('year'),
    month: Number(get('month')),
    day: get('day'),
    hour: get('hour') === '24' ? '00' : get('hour'),
    minute: get('minute'),
  };
}

export function formatDateGe(date: Date | string): string {
  const p = tbilisiParts(date);
  return `${Number(p.day)} ${KA_MONTHS_LONG[p.month - 1]}, ${p.year}`;
}

export function formatTimeGe(date: Date | string): string {
  const p = tbilisiParts(date);
  return `${p.hour}:${p.minute}`;
}

export function formatDateTimeGe(date: Date | string): string {
  return `${formatDateGe(date)}, ${formatTimeGe(date)}`;
}

export function formatDateShort(date: Date | string): string {
  const p = tbilisiParts(date);
  return `${Number(p.day)} ${KA_MONTHS_SHORT[p.month - 1]}`;
}

export function formatTimeDateCompact(date: Date | string): string {
  const d = parseAsUtc(date);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('hour')}:${get('minute')} ${get('day')}.${get('month')}`;
}

export function getDayBounds(date: Date): { start: Date; end: Date } {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
  return { start, end };
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60000);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function getWeekDays(date: Date): Date[] {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));

  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });
}

export function toInputDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toInputTimeValue(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

// Convert a Tbilisi-local date+time (from <input type=date> + <input type=time>)
// to a proper UTC ISO string. Independent of the browser's actual timezone.
// Asia/Tbilisi is fixed UTC+4 (no DST in Georgia).
export function tbilisiInputToUtcIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+04:00`).toISOString();
}

// Extract Tbilisi-local YYYY-MM-DD / HH:MM from a server datetime string,
// regardless of the browser's actual timezone.
export function tbilisiInputFromServer(input: Date | string): {
  date: string;
  time: string;
} {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(parseAsUtc(input));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour') === '24' ? '00' : get('hour')}:${get('minute')}`,
  };
}
