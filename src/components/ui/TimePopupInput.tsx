import { Clock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BusySlot } from '~/components/ui/TimePicker';
import { cn } from '~/lib/utils';

interface TimePopupInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  minHour?: number;
  maxHour?: number;
  /** Slot interval in minutes (default 15) */
  step?: number;
  busy?: BusySlot[];
  /** Match start vs end semantics for busy overlap (default 'start') */
  mode?: 'start' | 'end';
  placeholder?: string;
  className?: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function generateSlots(minHour: number, maxHour: number, step: number): string[] {
  const slots: string[] = [];
  const start = minHour * 60;
  const end = maxHour * 60;
  for (let m = start; m <= end; m += step) {
    slots.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  }
  return slots;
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

export function TimePopupInput({
  id,
  value,
  onChange,
  minHour = 9,
  maxHour = 20,
  step = 15,
  busy,
  mode = 'start',
  placeholder = 'საათის არჩევა',
  className,
}: TimePopupInputProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const slots = generateSlots(minHour, maxHour, step);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (!wrapperRef.current) return;
      if (!wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Auto-scroll the selected slot into view when opening.
  useEffect(() => {
    if (!open || !popoverRef.current) return;
    const el = popoverRef.current.querySelector<HTMLElement>('[data-active="true"]');
    el?.scrollIntoView({ block: 'center' });
  }, [open]);

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'w-full pl-3 pr-9 py-2 rounded-lg border border-cream-200 text-sm tabular-nums text-left',
          'focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300',
          !value && 'text-gray-400',
        )}
      >
        {value || placeholder}
      </button>
      <Clock
        size={14}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
      />

      {open && (
        <div
          ref={popoverRef}
          className="absolute z-50 mt-1 w-72 max-h-72 overflow-y-auto bg-white border border-cream-200 rounded-xl shadow-lg p-2"
        >
          <div className="grid grid-cols-3 gap-1.5">
            {slots.map((slot) => {
              const isSelected = slot === value;
              const busyEntry = findBusy(slot, busy, mode);
              return (
                <button
                  key={slot}
                  type="button"
                  data-active={isSelected ? 'true' : undefined}
                  onClick={() => {
                    onChange(slot);
                    setOpen(false);
                  }}
                  title={busyEntry ? `დაკავებულია: ${busyEntry.label}` : undefined}
                  className={cn(
                    'rounded-md px-2 py-1.5 text-sm font-medium transition-colors tabular-nums',
                    isSelected
                      ? 'bg-primary-500 text-white'
                      : busyEntry
                        ? 'bg-red-50 text-red-900 hover:bg-red-100'
                        : 'bg-cream-50 text-gray-700 hover:bg-primary-50 hover:text-primary-700',
                  )}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
