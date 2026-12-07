import { useRef } from 'react';
import { cn } from '~/lib/utils';

interface Option<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  name: string;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 text-sm',
  md: 'h-10 text-sm',
};

export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  name,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  className,
}: SegmentedControlProps<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  if (options.length === 0) {
    return <output className="text-sm text-gray-500">ვარიანტები არ არის ხელმისაწვდომი</output>;
  }

  const enabled = options.filter((o) => !o.disabled);
  const moveTo = (next: T) => {
    onChange(next);
    refs.current[next]?.focus();
  };

  const handleKey = (e: React.KeyboardEvent<HTMLButtonElement>, current: T) => {
    const idx = enabled.findIndex((o) => o.value === current);
    if (idx < 0) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo(enabled[(idx + 1) % enabled.length].value);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      moveTo(enabled[(idx - 1 + enabled.length) % enabled.length].value);
    } else if (e.key === 'Home') {
      e.preventDefault();
      moveTo(enabled[0].value);
    } else if (e.key === 'End') {
      e.preventDefault();
      moveTo(enabled[enabled.length - 1].value);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex rounded-lg border border-cream-200 bg-cream-50 p-0.5 gap-0.5',
        fullWidth && 'w-full',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          // biome-ignore lint/a11y/useSemanticElements: button-based radiogroup with roving tabindex
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[opt.value] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-disabled={opt.disabled}
            disabled={opt.disabled}
            tabIndex={active ? 0 : -1}
            name={name}
            onClick={() => !opt.disabled && onChange(opt.value)}
            onKeyDown={(e) => handleKey(e, opt.value)}
            className={cn(
              'inline-flex items-center justify-center rounded-md px-3 transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
              'min-h-11 sm:min-h-0',
              sizeClasses[size],
              fullWidth && 'flex-1',
              active
                ? 'bg-primary-500 text-white shadow-sm'
                : 'text-primary-700 hover:bg-cream-100 hover:text-primary-800',
              opt.disabled && 'opacity-50 cursor-not-allowed hover:bg-transparent',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
