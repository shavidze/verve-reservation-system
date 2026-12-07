# TAILWIND_FIRST

## Tailwind-First Styling წესები

### აკრძალული

```tsx
// არა - Custom CSS files
import './Button.css'

// არა - CSS Modules
import styles from './Button.module.css'

// არა - Inline styles
<div style={{ padding: '16px', background: '#8b6f5c' }} />

// არა - Hardcoded hex colors
<div className="bg-[#8b6f5c]" />

// არა - Hardcoded spacing
<div className="p-[15px]" />
```

### სწორი მიდგომა

```tsx
// Design tokens
<div className="bg-primary-500 text-white" />
<div className="bg-cream-50 border-cream-200" />

// Spacing scale (4px base)
<div className="p-4 gap-2" />
<div className="space-y-6" />

// Responsive (mobile-first)
<div className="p-4 md:p-6 lg:p-8" />

// States
<button className="bg-primary-500 hover:bg-primary-600 active:bg-primary-700" />

// Focus
<button className="focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />

// Disabled
<button className="disabled:opacity-50 disabled:cursor-not-allowed" />

// Transitions
<div className="transition-colors duration-200" />
```

### cn() Utility

```tsx
import { cn } from '~/lib/utils';

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'px-4 py-2 rounded-lg font-medium transition-colors duration-200',
        variant === 'primary' && 'bg-primary-500 text-white hover:bg-primary-600',
        variant === 'secondary' && 'bg-cream-100 text-primary-800 hover:bg-cream-200',
        variant === 'outline' && 'border border-primary-300 text-primary-700 hover:bg-cream-50',
        className
      )}
      {...props}
    />
  );
}
```

### Aesthetic Center Theme Colors

| Token | გამოყენება |
|-------|------------|
| `cream-*` | თბილი ფონები |
| `primary-*` | მთავარი (warm brown #8b6f5c) |
| `accent-*` | აქცენტი (rose/gold) |
| `status-*` | ჯავშნის სტატუსები |

### Container Pattern

```tsx
<div className="max-w-7xl mx-auto px-4 py-6">
  {/* content */}
</div>
```

### Common Patterns

```tsx
// Card
<div className="bg-white rounded-xl shadow-sm border border-cream-200 p-4" />

// Appointment Card
<div className="bg-cream-50 rounded-lg border-l-4 border-primary-500 p-3" />

// Section spacing
<div className="space-y-6" />

// Touch targets (min 44px)
<button className="min-h-[44px] px-4 py-2" />
```

## როდის გამოვიყენო?

ყოველთვის, როცა UI კომპონენტს ქმნი ან ასტილავ.
