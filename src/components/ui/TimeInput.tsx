import { Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '~/lib/utils';

interface TimeInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  /** Unused — kept for API compatibility */
  minHour?: number;
  /** Unused — kept for API compatibility */
  maxHour?: number;
  /** Unused — kept for API compatibility */
  step?: number;
  /** Unused — kept for API compatibility */
  dateLabel?: string;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function normalize(raw: string): string | null {
  const trimmed = raw.replace(/\s+/g, '');
  const match = trimmed.match(/^(\d{1,2})[:.,]?(\d{1,2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return `${pad(h)}:${pad(m)}`;
}

export function TimeInput({
  id,
  value,
  onChange,
  placeholder = 'HH:MM',
  className,
}: TimeInputProps) {
  const [raw, setRaw] = useState(value);

  useEffect(() => {
    setRaw(value);
  }, [value]);

  const commit = () => {
    const n = normalize(raw);
    if (n) {
      setRaw(n);
      if (n !== value) onChange(n);
    } else {
      setRaw(value);
    }
  };

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            setRaw(value);
            e.currentTarget.blur();
          }
        }}
        placeholder={placeholder}
        className={cn(
          'w-full pl-3 pr-9 py-2 rounded-lg border border-cream-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300',
          className,
        )}
      />
      <Clock
        size={14}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
      />
    </div>
  );
}
