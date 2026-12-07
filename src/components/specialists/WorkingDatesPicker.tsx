import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '~/lib/utils';
import { toInputDateValue } from '~/lib/utils/date';

const WEEKDAYS_GE = ['ორ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ'];
const MONTHS_GE = [
  'იანვარი',
  'თებერვალი',
  'მარტი',
  'აპრილი',
  'მაისი',
  'ივნისი',
  'ივლისი',
  'აგვისტო',
  'სექტემბერი',
  'ოქტომბერი',
  'ნოემბერი',
  'დეკემბერი',
];

interface WorkingDatesPickerProps {
  /** Selected dates in ISO format (yyyy-MM-dd) */
  value: string[];
  onChange: (dates: string[]) => void;
  /** Disable dates before today */
  disablePast?: boolean;
}

function getMonthGrid(year: number, month: number): Array<Date | null> {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  // Mon-first: getDay() Sun=0 → shift so Mon=0
  const startOffset = (first.getDay() + 6) % 7;
  const totalCells = startOffset + last.getDate();
  const rows = Math.ceil(totalCells / 7);
  const cells: Array<Date | null> = [];
  for (let i = 0; i < rows * 7; i += 1) {
    const dayNum = i - startOffset + 1;
    if (dayNum < 1 || dayNum > last.getDate()) cells.push(null);
    else cells.push(new Date(year, month, dayNum));
  }
  return cells;
}

export function WorkingDatesPicker({
  value,
  onChange,
  disablePast = true,
}: WorkingDatesPickerProps) {
  const [anchor, setAnchor] = useState(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });

  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const selectedSet = useMemo(() => new Set(value), [value]);
  const cells = useMemo(() => getMonthGrid(anchor.getFullYear(), anchor.getMonth()), [anchor]);

  const monthLabel = `${MONTHS_GE[anchor.getMonth()]} ${anchor.getFullYear()}`;

  const shiftMonth = (delta: number) => {
    setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1));
  };

  const toggleDate = (d: Date) => {
    const iso = toInputDateValue(d);
    if (selectedSet.has(iso)) {
      onChange(value.filter((v) => v !== iso));
    } else {
      onChange([...value, iso].sort());
    }
  };

  const datesInScope = (scope: 'month' | 'year'): Date[] => {
    if (scope === 'month') {
      return cells.filter((d): d is Date => d !== null);
    }
    const year = anchor.getFullYear();
    const list: Date[] = [];
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      list.push(new Date(d));
    }
    return list;
  };

  const selectWeekdays = (scope: 'month' | 'year', codes: number[]) => {
    const next = new Set(value);
    for (const d of datesInScope(scope)) {
      if (disablePast && d < today) continue;
      const idx = (d.getDay() + 6) % 7;
      if (codes.includes(idx)) next.add(toInputDateValue(d));
    }
    onChange(Array.from(next).sort());
  };

  const clearScope = (scope: 'month' | 'year') => {
    if (scope === 'month') {
      const next = value.filter((iso) => {
        const d = new Date(`${iso}T00:00:00`);
        return d.getFullYear() !== anchor.getFullYear() || d.getMonth() !== anchor.getMonth();
      });
      onChange(next);
    } else {
      const next = value.filter((iso) => {
        const d = new Date(`${iso}T00:00:00`);
        return d.getFullYear() !== anchor.getFullYear();
      });
      onChange(next);
    }
  };

  return (
    <div className="border border-cream-200 rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          className="p-1.5 rounded hover:bg-cream-100"
          aria-label="წინა თვე"
        >
          <ChevronLeft size={16} />
        </button>
        <p className="text-sm font-medium text-gray-700">{monthLabel}</p>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="p-1.5 rounded hover:bg-cream-100"
          aria-label="შემდეგი თვე"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-[10px] text-center text-gray-400">
        {WEEKDAYS_GE.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) {
            const emptyKey = `e-${anchor.getFullYear()}-${anchor.getMonth()}-${i}`;
            return <div key={emptyKey} />;
          }
          const iso = toInputDateValue(d);
          const isSelected = selectedSet.has(iso);
          const isPast = disablePast && d < today;
          const isToday = iso === toInputDateValue(today);
          return (
            <button
              type="button"
              key={iso}
              disabled={isPast}
              onClick={() => toggleDate(d)}
              className={cn(
                'h-8 rounded text-xs tabular-nums transition-colors',
                isPast && 'text-gray-300 cursor-not-allowed',
                !isPast && !isSelected && 'hover:bg-cream-100 text-gray-700',
                isSelected && 'bg-primary-500 text-white font-semibold',
                !isSelected && !isPast && isToday && 'ring-1 ring-primary-300',
              )}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-cream-100 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-gray-500 shrink-0 w-24">
            ამ თვისთვის:
          </span>
          <button
            type="button"
            onClick={() => selectWeekdays('month', [0, 1, 2, 3, 4])}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-primary-50 hover:text-primary-700"
          >
            ორშ–პარ
          </button>
          <button
            type="button"
            onClick={() => selectWeekdays('month', [0, 1, 2, 3, 4, 5])}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-primary-50 hover:text-primary-700"
          >
            ორშ–შაბ
          </button>
          <button
            type="button"
            onClick={() => selectWeekdays('month', [0, 1, 2, 3, 4, 5, 6])}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-primary-50 hover:text-primary-700"
          >
            ყველა დღე
          </button>
          <button
            type="button"
            onClick={() => clearScope('month')}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-red-50 hover:text-red-600 ml-auto"
          >
            გასუფთავება
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-gray-500 shrink-0 w-24">
            {anchor.getFullYear()} წლისთვის:
          </span>
          <button
            type="button"
            onClick={() => selectWeekdays('year', [0, 1, 2, 3, 4])}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-primary-50 hover:text-primary-700"
          >
            ორშ–პარ
          </button>
          <button
            type="button"
            onClick={() => selectWeekdays('year', [0, 1, 2, 3, 4, 5])}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-primary-50 hover:text-primary-700"
          >
            ორშ–შაბ
          </button>
          <button
            type="button"
            onClick={() => selectWeekdays('year', [0, 1, 2, 3, 4, 5, 6])}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-primary-50 hover:text-primary-700"
          >
            ყველა დღე
          </button>
          <button
            type="button"
            onClick={() => clearScope('year')}
            className="text-[11px] px-2 py-1 rounded bg-cream-100 hover:bg-red-50 hover:text-red-600 ml-auto"
          >
            გასუფთავება
          </button>
        </div>
      </div>

      {value.length > 0 && (
        <p className="text-[11px] text-gray-500">სულ არჩეული: {value.length} დღე</p>
      )}
    </div>
  );
}
