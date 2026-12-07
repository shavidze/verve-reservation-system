# New Component

ახალი კომპონენტის შესაქმნელად გამოიყენე ეს primitives:

## გამოსაყენებელი Primitives

1. `primitives/COMPONENT_PATTERNS.md` - Named exports, Props
2. `primitives/TAILWIND_FIRST.md` - Styling rules
3. `primitives/DESIGN_TOKENS.md` - Colors, spacing (cream, primary, accent)
4. `primitives/TYPESCRIPT_STRICT.md` - TypeScript types

## შესაქმნელი ფაილი

```
src/components/ui/[Component].tsx           # primitive UI (Button, Input, Modal)
src/components/[feature]/[Component].tsx     # feature-specific (AppointmentCard, ClientSearch)
```

## Component Template

```tsx
import { cn } from '~/lib/utils';
import type { ReactNode } from 'react';

interface ComponentProps {
  children: ReactNode;
  className?: string;
}

export function Component({ children, className }: ComponentProps) {
  return (
    <div className={cn('base-classes', className)}>
      {children}
    </div>
  );
}
```

## Checklist

- [ ] Named export (არა default)
- [ ] Props interface (XProps)
- [ ] `className` prop for customization
- [ ] `cn()` for conditional classes
- [ ] Design token colors (no hex)
- [ ] Hover/focus/disabled states
- [ ] Mobile-first responsive
- [ ] TypeScript strict (no any)
- [ ] Georgian labels
