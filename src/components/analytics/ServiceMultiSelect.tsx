import { Check, ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Popover } from '~/components/ui/Popover';
import { ka } from '~/i18n/ka';
import type { Service } from '~/lib/types';
import { cn } from '~/lib/utils';

interface ServiceMultiSelectProps {
  id?: string;
  services: Service[];
  value: number[];
  onChange: (ids: number[]) => void;
}

export function ServiceMultiSelect({ id, services, value, onChange }: ServiceMultiSelectProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(() => new Set(value), [value]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? services.filter((s) => s.name.toLowerCase().includes(q)) : services;
  }, [services, query]);

  const toggle = (serviceId: number) =>
    onChange(
      selected.has(serviceId) ? value.filter((v) => v !== serviceId) : [...value, serviceId],
    );

  // მონიშნავს ძებნის შედეგებს (მაგ. "ლაზერ" → ყველა ლაზერის სერვისი ერთად).
  const selectFiltered = () =>
    onChange(Array.from(new Set([...value, ...filtered.map((s) => s.id)])));

  const selectedCount = `${value.length} ${ka.retention.selectedProcedures}`;
  const label =
    value.length === 0
      ? ka.retention.allProcedures
      : value.length === 1
        ? (services.find((s) => s.id === value[0])?.name ?? selectedCount)
        : selectedCount;

  return (
    <>
      <button
        id={id}
        ref={setAnchor}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm text-left focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
      >
        <span className="truncate">{label}</span>
        <ChevronDown
          size={14}
          className={cn('shrink-0 text-gray-400 transition-transform', open && 'rotate-180')}
        />
      </button>

      <Popover
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        ariaLabel={ka.retention.procedures}
        className="w-72 p-2"
      >
        <div className="relative mb-2">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ka.retention.searchProcedure}
            className="w-full rounded-lg border border-cream-300 py-1.5 pl-8 pr-2 text-sm focus:border-primary-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between px-1 pb-1 text-xs">
          <button
            type="button"
            onClick={selectFiltered}
            className="text-primary-600 hover:text-primary-700"
          >
            {ka.common.all} ({filtered.length})
          </button>
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-gray-400 hover:text-gray-600"
            >
              {ka.retention.clear}
            </button>
          )}
        </div>

        <ul className="max-h-64 overflow-y-auto">
          {filtered.map((s) => {
            const isSelected = selected.has(s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => toggle(s.id)}
                  className="w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-left hover:bg-cream-100"
                >
                  <span
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                      isSelected
                        ? 'border-primary-600 bg-primary-600 text-white'
                        : 'border-cream-300',
                    )}
                  >
                    {isSelected && <Check size={12} />}
                  </span>
                  <span className="truncate">{s.name}</span>
                </button>
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="px-2 py-3 text-center text-sm text-gray-400">{ka.common.noData}</li>
          )}
        </ul>
      </Popover>
    </>
  );
}
