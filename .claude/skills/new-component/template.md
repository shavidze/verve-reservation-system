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
- [ ] Design token colors (cream-*, primary-*, accent-*)
- [ ] Hover/focus/disabled states
- [ ] Mobile-first responsive
- [ ] TypeScript strict (no any)
- [ ] Georgian text for user-facing labels
