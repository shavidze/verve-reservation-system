import { Clock } from 'lucide-react';
import { useMemo } from 'react';
import { cn } from '~/lib/utils';

export interface BusySlot {
  start: string;
  end: string;
  label: string;
  color?: string;
  clientName?: string;
}

interface TimePickerProps {
  value: string;
  onChange: (time: string) => void;
  min?: string;
  max?: string;
  step?: number;
  className?: string;
  busy?: BusySlot[];
  /**
   * 'start' (default) — slot t is busy if it falls within [busy.start, busy.end)
   *   (you can't START where someone's booked, but you CAN start at their end).
   * 'end' — slot t is busy if it falls strictly inside (busy.start, busy.end)
   *   (you can END at someone's start or end without overlap).
   */
  mode?: 'start' | 'end';
}

function generateTimeSlots(min: string, max: string, step: number): string[] {
  const slots: string[] = [];
  const [minH, minM] = min.split(':').map(Number);
  const [maxH, maxM] = max.split(':').map(Number);
  const startMinutes = minH * 60 + minM;
  const endMinutes = maxH * 60 + maxM;

  for (let m = startMinutes; m <= endMinutes; m += step) {
    const h = Math.floor(m / 60);
    const mins = m % 60;
    slots.push(`${String(h).padStart(2, '0')}:${String(mins).padStart(2, '0')}`);
  }

  return slots;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function findBusy(
  slot: string,
  busy: BusySlot[] | undefined,
  mode: 'start' | 'end',
): BusySlot | null {
  if (!busy || busy.length === 0) return null;
  const t = toMinutes(slot);
  for (const b of busy) {
    const bs = toMinutes(b.start);
    const be = toMinutes(b.end);
    const hit = mode === 'end' ? bs < t && t < be : bs <= t && t < be;
    if (hit) return b;
  }
  return null;
}

export function TimePicker({
  value,
  onChange,
  min = '10:00',
  max = '20:00',
  step = 30,
  className,
  busy,
  mode = 'start',
}: TimePickerProps) {
  const slots = useMemo(() => generateTimeSlots(min, max, step), [min, max, step]);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center gap-1.5 text-sm font-medium text-gray-500">
        <Clock size={14} />
        <span>{value || '—'}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {slots.map((slot) => {
          const isSelected = slot === value;
          const busyEntry = findBusy(slot, busy, mode);

          return (
            <button
              key={slot}
              type="button"
              onClick={() => onChange(slot)}
              title={busyEntry ? `დაკავებულია: ${busyEntry.label}` : undefined}
              className={cn(
                'relative rounded-lg px-2 py-2 text-sm font-medium transition-colors text-left',
                'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                isSelected
                  ? 'bg-primary-500 text-white'
                  : busyEntry
                    ? 'border border-red-200 bg-red-50 text-red-900 hover:bg-red-100'
                    : 'border border-cream-200 bg-cream-50 text-gray-700 hover:border-primary-300',
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span>{slot}</span>
                {busyEntry?.color && !isSelected && (
                  <span
                    className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: busyEntry.color }}
                  />
                )}
              </div>
              {busyEntry && !isSelected && (
                <div className="mt-0.5 text-[10px] leading-tight text-red-700/80 truncate">
                  {busyEntry.label}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
