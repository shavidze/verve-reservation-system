import type { Placement, Strategy } from '@floating-ui/react';
import {
  autoUpdate,
  FloatingFocusManager,
  FloatingPortal,
  flip,
  offset as offsetMiddleware,
  shift,
  useDismiss,
  useFloating,
  useInteractions,
  useRole,
} from '@floating-ui/react';
import type { ReactNode, RefObject } from 'react';
import { useEffect } from 'react';
import { cn } from '~/lib/utils';

interface PopoverProps {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  placement?: Placement;
  offset?: number;
  strategy?: Strategy;
  children: ReactNode;
  className?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  ariaLabel: string;
}

export function Popover({
  anchor,
  open,
  onClose,
  placement = 'bottom-start',
  offset = 8,
  strategy = 'fixed',
  children,
  className,
  initialFocus,
  ariaLabel,
}: PopoverProps) {
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (next) => {
      if (!next) onClose();
    },
    placement,
    strategy,
    middleware: [offsetMiddleware(offset), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  useEffect(() => {
    refs.setReference(anchor);
  }, [anchor, refs]);

  const dismiss = useDismiss(context, { outsidePress: true, escapeKey: true });
  const role = useRole(context, { role: 'dialog' });
  const { getFloatingProps } = useInteractions([dismiss, role]);

  if (!open || !anchor) return null;

  return (
    <FloatingPortal>
      <FloatingFocusManager context={context} modal={false} returnFocus initialFocus={initialFocus}>
        <div
          ref={refs.setFloating}
          style={floatingStyles}
          role="dialog"
          aria-label={ariaLabel}
          className={cn(
            'z-50 rounded-xl border border-cream-200 bg-white shadow-lg',
            'animate-in fade-in-0 zoom-in-95 duration-100',
            className,
          )}
          {...getFloatingProps()}
        >
          {children}
        </div>
      </FloatingFocusManager>
    </FloatingPortal>
  );
}
