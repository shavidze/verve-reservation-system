import { Clock, Zap } from 'lucide-react';
import type { BusySlot } from '~/components/ui/TimePicker';
import { cn } from '~/lib/utils';

interface BusyRangesPanelProps {
  busy: BusySlot[];
  totalDuration: number;
  workEndMinutes: number;
  nowMinutes: number | null;
  dateLabel: string;
  onPickStart: (time: string) => void;
  className?: string;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function BusyRangesPanel({
  busy,
  totalDuration,
  workEndMinutes,
  nowMinutes,
  dateLabel,
  onPickStart,
  className,
}: BusyRangesPanelProps) {
  const sorted = [...busy].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

  const candidates = Array.from(new Set(sorted.map((b) => b.end))).sort(
    (a, b) => toMinutes(a) - toMinutes(b),
  );

  const validChips = candidates.filter((chipTime) => {
    const startM = toMinutes(chipTime);
    const endM = startM + totalDuration;
    if (endM > workEndMinutes) return false;
    if (nowMinutes !== null && startM < nowMinutes) return false;
    for (const b of busy) {
      const bs = toMinutes(b.start);
      const be = toMinutes(b.end);
      if (startM < be && endM > bs) return false;
    }
    return true;
  });

  if (sorted.length === 0) {
    return (
      <div
        className={cn(
          'rounded-lg bg-cream-50 border border-cream-200 px-4 py-3 flex items-center gap-2 text-sm text-gray-600',
          className,
        )}
      >
        <Clock size={14} className="text-green-600" />
        <span>თავისუფალია მთელი დღე</span>
      </div>
    );
  }

  return (
    <div
      className={cn('rounded-lg bg-cream-50 border border-cream-200 p-3 space-y-2.5', className)}
    >
      <p className="text-xs font-medium text-gray-500">დაკავებული · {dateLabel}</p>
      <div className="space-y-1.5">
        {sorted.map((b, i) => (
          <div
            key={`${b.start}-${b.end}-${i}`}
            className="flex items-center gap-2.5 bg-white rounded-md py-1.5 pl-2.5 pr-3 border-l-4"
            style={{ borderLeftColor: b.color || '#8b6f5c' }}
          >
            <span className="text-xs font-medium text-gray-700 tabular-nums whitespace-nowrap">
              {b.start} — {b.end}
            </span>
            <span className="text-xs text-gray-500 truncate">
              {b.clientName ? `${b.clientName} · ${b.label}` : b.label}
            </span>
          </div>
        ))}
      </div>
      {validChips.length > 0 && (
        <div className="pt-2 border-t border-cream-200">
          <p className="text-xs font-medium text-gray-500 mb-1.5 flex items-center gap-1">
            <Zap size={12} className="text-primary-500" />
            შემდეგი თავისუფალი
          </p>
          <div className="flex flex-wrap gap-1.5">
            {validChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onPickStart(chip)}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100 transition-colors"
              >
                {chip}-დან
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
