# Component templates

## Generic UI primitive

```tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '~/lib/utils';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md';
  children: ReactNode;
}

export function Chip({ variant = 'primary', size = 'md', className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={cn(
        'rounded-lg font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed',
        'focus:outline-none focus:ring-2 focus:ring-primary-500',
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2 text-base',
        variant === 'primary' && 'bg-primary-500 text-white hover:bg-primary-600',
        variant === 'secondary' && 'bg-cream-100 text-primary-800 hover:bg-cream-200',
        variant === 'outline' && 'border border-primary-300 text-primary-700 hover:bg-cream-50',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
```

## Feature component

```tsx
import { cn } from '~/lib/utils';
import { formatTimeGe } from '~/lib/utils/date';
import type { Appointment } from '~/lib/types';

interface AppointmentCardProps {
  appointment: Appointment;
  className?: string;
}

export function AppointmentCard({ appointment, className }: AppointmentCardProps) {
  return (
    <div className={cn('bg-cream-50 rounded-lg border-l-4 border-primary-500 p-3', className)}>
      <h3 className="font-medium text-gray-900">{appointment.client.firstName}</h3>
      <p className="text-sm text-gray-500">{formatTimeGe(appointment.startTime)}</p>
    </div>
  );
}
```

Check the real field names in `src/lib/types.ts` before copying the feature example.

## Checklist

- [ ] Named export, `interface <Name>Props`, no `any`
- [ ] `className` prop merged last with `cn()`
- [ ] Design tokens only; hover/focus/disabled states; mobile-first
- [ ] Georgian user-facing text from `ka.ts` (and `term()` where the noun depends on the industry)
- [ ] Dates through `~/lib/utils/date`
- [ ] Biome clean
