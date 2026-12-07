import { Loader2, Tag, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { SegmentedControl } from '~/components/ui/SegmentedControl';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type {
  DiscountMode,
  ManualDiscount,
  ValidateDiscountResponse,
} from '~/lib/types';
import { cn } from '~/lib/utils';

const REASON_PRESETS = [
  ka.discount.presetXmas,
  ka.discount.presetVip,
  ka.discount.presetFriend,
  ka.discount.presetSeasonal,
  ka.discount.presetBirthday,
  ka.discount.presetCorporate,
];

export interface DiscountPickerValue {
  mode: DiscountMode;
  code?: string;                // when mode = 'code' and validated
  codeResult?: ValidateDiscountResponse | null;
  manual?: ManualDiscount | null;
}

interface DiscountPickerProps {
  totalPrice: number;
  value: DiscountPickerValue;
  onChange: (value: DiscountPickerValue) => void;
  className?: string;
}

export function DiscountPicker({ totalPrice, value, onChange, className }: DiscountPickerProps) {
  const [codeInput, setCodeInput] = useState(value.code ?? '');
  const [codeLoading, setCodeLoading] = useState(false);

  const calcManualAmount = (m: ManualDiscount): number => {
    if (m.type === 'Percentage') return Math.round((totalPrice * m.value) / 100 * 100) / 100;
    return Math.min(m.value, totalPrice);
  };

  const handleModeChange = (mode: DiscountMode) => {
    if (mode === 'none') {
      onChange({ mode: 'none' });
    } else if (mode === 'code') {
      onChange({ mode: 'code', code: '', codeResult: null });
      setCodeInput('');
    } else {
      onChange({
        mode: 'manual',
        manual: { type: 'Percentage', value: 0, reason: null },
      });
    }
  };

  const handleValidateCode = async () => {
    if (!codeInput.trim()) return;
    setCodeLoading(true);
    try {
      const result = await api.discounts.validate(codeInput.trim(), totalPrice);
      onChange({ mode: 'code', code: result.code, codeResult: result });
      toast.success(ka.discount.applied);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.discount.invalid);
      onChange({ mode: 'code', code: codeInput, codeResult: null });
    } finally {
      setCodeLoading(false);
    }
  };

  const updateManual = (patch: Partial<ManualDiscount>) => {
    if (value.mode !== 'manual') return;
    const newManual = { ...(value.manual ?? { type: 'Percentage', value: 0, reason: null }), ...patch };
    onChange({ mode: 'manual', manual: newManual });
  };

  const manual = value.manual;
  const manualDiscountAmount = manual && manual.value > 0 ? calcManualAmount(manual) : 0;
  const finalPriceManual = Math.max(0, totalPrice - manualDiscountAmount);

  return (
    <div className={cn('space-y-3 rounded-lg border border-cream-200 bg-cream-50/50 p-3', className)}>
      <div className="flex items-center gap-2">
        <Tag size={16} className="text-primary-500" />
        <span className="text-sm font-medium text-gray-700">{ka.discount.discount}</span>
      </div>

      <SegmentedControl<DiscountMode>
        name="discount-mode"
        ariaLabel={ka.discount.discount}
        fullWidth
        options={[
          { value: 'none', label: ka.discount.modeNone },
          { value: 'code', label: ka.discount.modeCode },
          { value: 'manual', label: ka.discount.modeManual },
        ]}
        value={value.mode}
        onChange={handleModeChange}
      />

      {value.mode === 'code' && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder={ka.discount.codePlaceholder}
              className="flex-1"
            />
            <Button onClick={handleValidateCode} disabled={!codeInput.trim() || codeLoading}>
              {codeLoading ? <Loader2 size={14} className="animate-spin" /> : ka.discount.apply}
            </Button>
          </div>
          {value.codeResult && (
            <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-md px-3 py-2 text-sm">
              <span className="text-green-700">
                ✓ {value.codeResult.code} ({value.codeResult.type === 'Percentage' ? `${value.codeResult.value}%` : `${value.codeResult.value}₾`})
              </span>
              <span className="font-semibold text-green-800">-{value.codeResult.discountAmount}₾</span>
            </div>
          )}
        </div>
      )}

      {value.mode === 'manual' && manual && (
        <div className="space-y-3">
          <div className="grid grid-cols-[auto_1fr] gap-2 items-end">
            <SegmentedControl
              name="manual-discount-type"
              ariaLabel={ka.discount.type}
              size="sm"
              options={[
                { value: 'Percentage', label: '%' },
                { value: 'Fixed', label: '₾' },
              ]}
              value={manual.type}
              onChange={(v) => updateManual({ type: v })}
            />
            <Input
              type="number"
              min="0"
              step={manual.type === 'Percentage' ? '1' : '0.5'}
              value={manual.value === 0 ? '' : manual.value}
              onChange={(e) => updateManual({ value: Number(e.target.value) || 0 })}
              placeholder={manual.type === 'Percentage' ? '25' : '50'}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-gray-700">{ka.discount.reasonOptional}</p>
            <Input
              value={manual.reason ?? ''}
              onChange={(e) => updateManual({ reason: e.target.value || null })}
              placeholder={ka.discount.reasonPlaceholder}
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateManual({ reason: preset })}
                  className={cn(
                    'text-xs px-2.5 py-1 rounded-full border transition-colors',
                    manual.reason === preset
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-white text-gray-600 border-cream-300 hover:bg-cream-100',
                  )}
                >
                  {preset}
                </button>
              ))}
              {manual.reason && (
                <button
                  type="button"
                  onClick={() => updateManual({ reason: null })}
                  className="text-xs px-2.5 py-1 rounded-full border bg-white text-red-500 border-red-200 hover:bg-red-50 inline-flex items-center gap-1"
                >
                  <X size={10} />
                  გასუფთავება
                </button>
              )}
            </div>
          </div>

          {manualDiscountAmount > 0 && (
            <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-md px-3 py-2 text-sm">
              <span className="text-green-700">
                {manual.type === 'Percentage' ? `${manual.value}% ${ka.discount.discount}` : `${ka.discount.discount} ${manual.value}₾`}
              </span>
              <span className="font-semibold text-green-800">
                {totalPrice}₾ → {finalPriceManual}₾ (-{manualDiscountAmount}₾)
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
