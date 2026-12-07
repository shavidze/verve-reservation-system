# New Component Template

შექმენი კომპონენტი შემდეგი template-ის მიხედვით.
წაიკითხე `primitives/COMPONENT_PATTERNS.md` და `primitives/TAILWIND_FIRST.md` დამატებით.

## ფაილის location

```
src/components/ui/[Component].tsx           # primitive UI
src/components/[feature]/[Component].tsx     # feature-specific
```

## Template (UI Component)

```tsx
import { cn } from '~/lib/utils';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ComponentProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Component({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ComponentProps) {
  return (
    <button
      className={cn(
        'rounded-lg font-medium transition-colors duration-200',
        size === 'sm' && 'px-3 py-1.5 text-sm',
        size === 'md' && 'px-4 py-2 text-base',
        size === 'lg' && 'px-6 py-3 text-lg',
        variant === 'primary' && 'bg-primary-500 text-white hover:bg-primary-600',
        variant === 'secondary' && 'bg-cream-100 text-primary-800 hover:bg-cream-200',
        variant === 'outline' && 'border border-primary-300 text-primary-700 hover:bg-cream-50',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
```

## Template (Feature Component)

```tsx
import { cn } from '~/lib/utils';
import { formatTimeGe } from '~/lib/utils/date';

interface AppointmentCardProps {
  appointment: {
    id: number;
    startTime: string;
    client: { firstName: string; lastName: string };
    service: { name: string };
  };
  className?: string;
}

export function AppointmentCard({ appointment, className }: AppointmentCardProps) {
  return (
    <div className={cn('bg-cream-50 rounded-lg border-l-4 border-primary-500 p-3', className)}>
      <h3 className="font-medium text-gray-900">
        {appointment.client.firstName} {appointment.client.lastName}
      </h3>
      <p className="text-sm text-gray-500">
        {formatTimeGe(appointment.startTime)} - {appointment.service.name}
      </p>
    </div>
  );
}
```
