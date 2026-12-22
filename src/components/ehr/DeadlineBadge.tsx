import { ka } from '~/i18n/ka';
import { cn } from '~/lib/utils';

interface DeadlineBadgeProps {
  daysLeft: number;
  className?: string;
}

export function DeadlineBadge({ daysLeft, className }: DeadlineBadgeProps) {
  const label =
    daysLeft < 0
      ? ka.ehr.daysOverdue.replace('{days}', String(-daysLeft))
      : daysLeft === 0
        ? ka.ehr.dueToday
        : ka.ehr.daysLeft.replace('{days}', String(daysLeft));

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        daysLeft < 0
          ? 'bg-red-100 text-red-700'
          : daysLeft <= 3
            ? 'bg-amber-100 text-amber-800'
            : 'bg-blue-100 text-blue-700',
        className,
      )}
    >
      {label}
    </span>
  );
}
