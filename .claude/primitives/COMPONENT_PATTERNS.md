# COMPONENT_PATTERNS

## React Component Patterns

### Export წესები

```tsx
// Named export — ყველა კომპონენტი და გვერდი
export function Button({ ...props }: ButtonProps) { }
export function AppointmentsPage() { }

// Default export — არასდროს (Vite SPA-ში არ სჭირდება)
```

### Props Interface

```tsx
// Extend HTML attrs when wrapping native elements
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  children: ReactNode;
}

// Domain-specific props
interface AppointmentCardProps {
  appointment: CalendarAppointment;
  onStatusChange?: (id: string, status: string) => void;
  className?: string;
}

// Always include className for customization
interface CardProps {
  children: ReactNode;
  className?: string;
}
```

### Component Structure

```tsx
import { cn } from '~/lib/utils';

interface AppointmentCardProps {
  appointment: CalendarAppointment;
  className?: string;
}

export function AppointmentCard({ appointment, className }: AppointmentCardProps) {
  return (
    <div className={cn('bg-cream-50 rounded-lg border-l-4 border-primary-500 p-3', className)}>
      <h3 className="font-medium text-gray-900">
        {appointment.client.firstName} {appointment.client.lastName}
      </h3>
      <p className="text-sm text-gray-500">
        {appointment.service.name}
      </p>
    </div>
  );
}
```

### Default Values

```tsx
export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'rounded-lg font-medium transition-colors',
        sizeClasses[size],
        variantClasses[variant],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? 'იტვირთება...' : children}
    </button>
  );
}
```

### არასწორი მაგალითი

```tsx
// არა - default export
export default function Button() { }

// არა - 'use client' (Vite SPA-ში არ სჭირდება)
'use client';

// არა - forwardRef (React 19-ში არ სჭირდება)
const Button = forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => { });

// არა - class component
class Button extends React.Component { }
```

## როდის გამოვიყენო?

ყოველთვის, როცა React კომპონენტს ქმნი.
