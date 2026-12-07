import { Check } from 'lucide-react';
import type { Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';

interface SpecialistPickerProps {
  specialists: Specialist[];
  selected: number | null;
  onSelect: (id: number) => void;
}

export function SpecialistPicker({ specialists, selected, onSelect }: SpecialistPickerProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {specialists.map((s) => {
        const isSelected = selected === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(s.id)}
            className={cn(
              'relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
              isSelected
                ? 'border-current shadow-md scale-[1.02]'
                : 'border-cream-200 hover:border-cream-300 hover:shadow-sm',
            )}
            style={isSelected ? { borderColor: s.color, backgroundColor: `${s.color}10` } : undefined}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold"
              style={{ backgroundColor: s.color }}
            >
              {s.name.charAt(0)}
            </div>
            <div className="text-center">
              <p className="font-medium text-sm text-gray-900">{s.name}</p>
              {s.specialty && (
                <p className="text-xs text-gray-400 mt-0.5">{s.specialty}</p>
              )}
            </div>
            {isSelected && (
              <div
                className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white"
                style={{ backgroundColor: s.color }}
              >
                <Check size={12} />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
