import { cn } from '~/lib/utils';

interface SummaryCardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  warning?: boolean;
}

export function SummaryCard({ label, value, sub, accent, warning }: SummaryCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border p-4',
        accent
          ? 'bg-primary-50 border-primary-200'
          : warning
            ? 'bg-yellow-50 border-yellow-200'
            : 'bg-white border-cream-200',
      )}
    >
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p
        className={cn(
          'text-lg font-bold',
          accent ? 'text-primary-700' : warning ? 'text-yellow-700' : 'text-gray-900',
        )}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
