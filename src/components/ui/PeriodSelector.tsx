import { ka } from '~/i18n/ka';
import { cn } from '~/lib/utils';
import { toInputDateValue } from '~/lib/utils/date';

type PeriodPreset = '1m' | '3m' | '6m' | '1y' | 'custom';

interface PeriodSelectorProps {
  value: PeriodPreset;
  onChange: (preset: PeriodPreset) => void;
}

const presets: { key: PeriodPreset; label: string }[] = [
  { key: '1m', label: ka.period.month1 },
  { key: '3m', label: ka.period.month3 },
  { key: '6m', label: ka.period.month6 },
  { key: '1y', label: ka.period.year1 },
  { key: 'custom', label: ka.period.custom },
];

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  return (
    <div className="flex gap-1">
      {presets.map((p) => (
        <button
          key={p.key}
          type="button"
          onClick={() => onChange(p.key)}
          className={cn(
            'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
            value === p.key
              ? 'bg-primary-600 text-white'
              : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

export function getDateRange(preset: PeriodPreset): { startDate: string; endDate: string } {
  const today = new Date();
  const end = toInputDateValue(today);
  const start = new Date(today);

  switch (preset) {
    case '1m':
      start.setMonth(start.getMonth() - 1);
      break;
    case '3m':
      start.setMonth(start.getMonth() - 3);
      break;
    case '6m':
      start.setMonth(start.getMonth() - 6);
      break;
    case '1y':
      start.setFullYear(start.getFullYear() - 1);
      break;
    case 'custom':
      start.setMonth(start.getMonth() - 1);
      break;
  }

  return { startDate: toInputDateValue(start), endDate: end };
}

export type { PeriodPreset };
