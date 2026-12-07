import { Calendar as CalendarIcon, ChevronDown, Filter } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RetentionReport } from '~/components/analytics/RetentionReport';
import { ServiceMultiSelect } from '~/components/analytics/ServiceMultiSelect';
import { useAuth } from '~/components/auth/AuthProvider';
import { Calendar } from '~/components/ui/Calendar';
import type { PeriodPreset } from '~/components/ui/PeriodSelector';
import { getDateRange, PeriodSelector } from '~/components/ui/PeriodSelector';
import { ka } from '~/i18n/ka';
import type { ClientRetentionResult } from '~/lib/api';
import { api } from '~/lib/api';
import type { Service, Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';
import { formatDateShort, toInputDateValue } from '~/lib/utils/date';

const PRESETS: PeriodPreset[] = ['1m', '3m', '6m', '1y', 'custom'];

/** "yyyy-MM-dd" → ლოკალური Date (UTC-ით parse-ს დღე არ გადაუხტეს). */
function fromInputDate(value: string): Date | undefined {
  const [y, m, d] = value.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : undefined;
}

interface DateChipProps {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

function DateChip({ value, placeholder, onChange }: DateChipProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const date = fromInputDate(value);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
          date ? 'bg-primary-500 text-white' : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
        )}
      >
        <CalendarIcon size={14} />
        {date ? formatDateShort(date) : placeholder}
        <ChevronDown size={12} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(day) => {
              if (day) onChange(toInputDateValue(day));
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function AnalyticsPage() {
  const { isSuperAdmin, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // ფილტრები URL-ში ინახება, რომ გვერდის განახლებისას/გაზიარებისას არ დაიკარგოს.
  const [period, setPeriod] = useState<PeriodPreset>(() => {
    const p = searchParams.get('period') as PeriodPreset | null;
    return p && PRESETS.includes(p) ? p : '1m';
  });
  const [customStart, setCustomStart] = useState(() => searchParams.get('startDate') ?? '');
  const [customEnd, setCustomEnd] = useState(() => searchParams.get('endDate') ?? '');
  const [specialistId, setSpecialistId] = useState(() => searchParams.get('specialistId') ?? '');
  const [serviceIds, setServiceIds] = useState<number[]>(() =>
    (searchParams.get('serviceIds') ?? '')
      .split(',')
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
  );

  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [data, setData] = useState<ClientRetentionResult | null>(null);
  const [loading, setLoading] = useState(true);

  const presetRange = getDateRange(period);
  const startDate = period === 'custom' && customStart ? customStart : presetRange.startDate;
  const endDate = period === 'custom' && customEnd ? customEnd : presetRange.endDate;

  useEffect(() => {
    const next = new URLSearchParams();
    next.set('period', period);
    if (period === 'custom') {
      if (customStart) next.set('startDate', customStart);
      if (customEnd) next.set('endDate', customEnd);
    }
    if (specialistId) next.set('specialistId', specialistId);
    if (serviceIds.length > 0) next.set('serviceIds', serviceIds.join(','));
    setSearchParams(next, { replace: true });
  }, [period, customStart, customEnd, specialistId, serviceIds, setSearchParams]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    api.specialists
      .list(false)
      .then((list) => setSpecialists(list as Specialist[]))
      .catch((err) => console.error(err));
    api.services
      .list()
      .then((list) => setServices(list as Service[]))
      .catch((err) => console.error(err));
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    let cancelled = false;
    setLoading(true);
    api.analytics
      .getClientRetention({ startDate, endDate, specialistId, serviceIds })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin, startDate, endDate, specialistId, serviceIds]);

  if (authLoading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }
  if (!isSuperAdmin) {
    return <div className="p-8 text-center text-gray-400">წვდომა აკრძალულია</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold text-gray-900">{ka.retention.title}</h1>
        <span className="text-xs text-gray-400">{ka.retention.completedOnly}</span>
      </div>

      <div className="bg-white rounded-xl border border-cream-200 p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Filter size={16} className="text-gray-400" />
          <span className="text-sm font-medium text-gray-700">{ka.report.filter}</span>
        </div>

        <div className="overflow-x-auto">
          <PeriodSelector value={period} onChange={setPeriod} />
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-3">
            <DateChip value={customStart} placeholder={ka.report.from} onChange={setCustomStart} />
            <span className="text-gray-400 text-sm">—</span>
            <DateChip value={customEnd} placeholder={ka.report.to} onChange={setCustomEnd} />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="analytics-specialist-filter"
              className="block text-sm font-medium text-gray-700"
            >
              {ka.specialist.title}
            </label>
            <select
              id="analytics-specialist-filter"
              value={specialistId}
              onChange={(e) => setSpecialistId(e.target.value)}
              className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="">{ka.specialist.all}</option>
              {specialists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label
              htmlFor="analytics-service-filter"
              className="block text-sm font-medium text-gray-700"
            >
              {ka.retention.procedures}
            </label>
            <ServiceMultiSelect
              id="analytics-service-filter"
              services={services}
              value={serviceIds}
              onChange={setServiceIds}
            />
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>
      ) : data ? (
        <div className={cn('transition-opacity', loading && 'opacity-60')}>
          <RetentionReport data={data} isFiltered={!!specialistId || serviceIds.length > 0} />
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.common.noData}
        </div>
      )}
    </div>
  );
}
