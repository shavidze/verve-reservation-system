import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { localize } from '~/lib/terminology';
import { cn } from '~/lib/utils';
import { getWeekDays, toInputDateValue } from '~/lib/utils/date';

const WEEKDAYS_GE = ['ორ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვ'];
const MONTHS_GE = [
  'იან',
  'თებ',
  'მარ',
  'აპრ',
  'მაი',
  'ივნ',
  'ივლ',
  'აგვ',
  'სექ',
  'ოქტ',
  'ნოე',
  'დეკ',
];

interface WeekStripProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  disablePast?: boolean;
  className?: string;
  /** Allowed specific ISO dates (yyyy-MM-dd). If provided (non-null), dates outside are disabled. */
  allowedDates?: string[] | null;
}

export function WeekStrip({
  selectedDate,
  onDateChange,
  disablePast = true,
  className,
  allowedDates,
}: WeekStripProps) {
  const allowedSet = useMemo(
    () => (allowedDates && allowedDates.length > 0 ? new Set(allowedDates) : null),
    [allowedDates],
  );
  const [anchor, setAnchor] = useState(() => new Date(`${selectedDate}T00:00:00`));

  const days = useMemo(() => getWeekDays(anchor), [anchor]);

  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const monthLabel = useMemo(() => {
    const first = days[0];
    const last = days[6];
    const firstMonth = MONTHS_GE[first.getMonth()];
    const lastMonth = MONTHS_GE[last.getMonth()];
    const year = first.getFullYear();
    return firstMonth === lastMonth
      ? `${firstMonth} ${year}`
      : `${firstMonth} — ${lastMonth} ${year}`;
  }, [days]);

  const shiftBy = (deltaDays: number) => {
    const next = new Date(days[0]);
    next.setDate(next.getDate() + deltaDays);
    setAnchor(next);
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftBy(-7)}
          className="p-1.5 rounded hover:bg-cream-100 transition-colors"
          aria-label="წინა კვირა"
        >
          <ChevronLeft size={18} />
        </button>
        <p className="text-sm font-medium text-gray-700">{monthLabel}</p>
        <button
          type="button"
          onClick={() => shiftBy(7)}
          className="p-1.5 rounded hover:bg-cream-100 transition-colors"
          aria-label="შემდეგი კვირა"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d, i) => {
          const dateStr = toInputDateValue(d);
          const isSelected = dateStr === selectedDate;
          const isPast = disablePast && d < today;
          const isToday = dateStr === toInputDateValue(today);
          const isDayOff = allowedSet != null ? !allowedSet.has(dateStr) : false;
          const isDisabled = isPast || isDayOff;
          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => !isDisabled && onDateChange(dateStr)}
              disabled={isDisabled}
              title={isDayOff ? localize('სპეციალისტი ამ დღეს არ მუშაობს') : undefined}
              className={cn(
                'flex flex-col items-center justify-center py-2 rounded-md transition-colors',
                isPast && 'text-gray-300 cursor-not-allowed',
                isDayOff && !isPast && 'text-gray-300 cursor-not-allowed line-through',
                !isDisabled && !isSelected && 'hover:bg-cream-100 text-gray-700',
                isSelected && 'bg-primary-500 text-white',
                !isSelected && !isDisabled && isToday && 'ring-1 ring-primary-300',
              )}
            >
              <span
                className={cn(
                  'text-[10px]',
                  isSelected ? 'text-white/80' : isDayOff ? 'text-gray-300' : 'text-gray-400',
                )}
              >
                {WEEKDAYS_GE[i]}
              </span>
              <span className="text-sm font-semibold tabular-nums">{d.getDate()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
