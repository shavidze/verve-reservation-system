import {
  Banknote,
  Calendar as CalendarIcon,
  ChevronDown,
  Filter,
  LineChart,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '~/components/auth/AuthProvider';
import { AnalyticsTab } from '~/components/payments/AnalyticsTab';
import { PaidTransactionsList } from '~/components/payments/PaidTransactionsList';
import { Calendar } from '~/components/ui/Calendar';
import type { PeriodPreset } from '~/components/ui/PeriodSelector';
import { getDateRange, PeriodSelector } from '~/components/ui/PeriodSelector';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';
import { formatDateShort, toInputDateValue } from '~/lib/utils/date';

type PaymentTab = 'paid' | 'analytics';

export function PaymentsPage() {
  const { isSuperAdmin } = useAuth();
  const [tab, setTab] = useState<PaymentTab>('paid');
  const [specialists, setSpecialists] = useState<Specialist[]>([]);

  // Filters
  const [period, setPeriod] = useState<PeriodPreset>('1m');
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>(undefined);
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>(undefined);
  const [startCalOpen, setStartCalOpen] = useState(false);
  const [endCalOpen, setEndCalOpen] = useState(false);
  const startCalRef = useRef<HTMLDivElement>(null);
  const endCalRef = useRef<HTMLDivElement>(null);
  const [specialistFilter, setSpecialistFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');

  useEffect(() => {
    api.specialists
      .list()
      .then((data) => {
        if (Array.isArray(data)) setSpecialists(data as Specialist[]);
      })
      .catch((err) => console.error(err));
  }, []);

  // Close calendar dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (startCalRef.current && !startCalRef.current.contains(e.target as Node))
        setStartCalOpen(false);
      if (endCalRef.current && !endCalRef.current.contains(e.target as Node)) setEndCalOpen(false);
    }
    if (startCalOpen || endCalOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [startCalOpen, endCalOpen]);

  // Compute effective dates
  const periodDates = getDateRange(period);
  const startDate =
    period === 'custom' && customStartDate
      ? toInputDateValue(customStartDate)
      : periodDates.startDate;
  const endDate =
    period === 'custom' && customEndDate ? toInputDateValue(customEndDate) : periodDates.endDate;

  if (!isSuperAdmin) {
    return <div className="p-8 text-center text-gray-400">წვდომა აკრძალულია</div>;
  }

  const tabs: { key: PaymentTab; label: string; icon: typeof Banknote }[] = [
    { key: 'paid', label: ka.tabs.paid, icon: Banknote },
    { key: 'analytics', label: ka.tabs.analytics, icon: LineChart },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{ka.nav.payments}</h1>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-cream-200 p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Filter size={16} className="text-gray-400" />
          <span className="text-sm font-medium text-gray-700">{ka.report.filter}</span>
        </div>

        <PeriodSelector value={period} onChange={setPeriod} />

        {period === 'custom' && (
          <div className="flex items-center gap-3">
            {/* Start date */}
            <div className="relative" ref={startCalRef}>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStartCalOpen((o) => !o);
                    setEndCalOpen(false);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                    customStartDate
                      ? 'bg-primary-500 text-white'
                      : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                  )}
                >
                  <CalendarIcon size={14} />
                  {customStartDate ? formatDateShort(customStartDate) : ka.report.from}
                  <ChevronDown
                    size={12}
                    className={cn('transition-transform', startCalOpen && 'rotate-180')}
                  />
                </button>
                {customStartDate && (
                  <button
                    type="button"
                    onClick={() => setCustomStartDate(undefined)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-200 transition-colors"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {startCalOpen && (
                <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
                  <Calendar
                    mode="single"
                    selected={customStartDate}
                    onSelect={(day) => {
                      setCustomStartDate(day);
                      setStartCalOpen(false);
                    }}
                  />
                </div>
              )}
            </div>

            <span className="text-gray-400 text-sm">—</span>

            {/* End date */}
            <div className="relative" ref={endCalRef}>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEndCalOpen((o) => !o);
                    setStartCalOpen(false);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                    customEndDate
                      ? 'bg-primary-500 text-white'
                      : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                  )}
                >
                  <CalendarIcon size={14} />
                  {customEndDate ? formatDateShort(customEndDate) : ka.report.to}
                  <ChevronDown
                    size={12}
                    className={cn('transition-transform', endCalOpen && 'rotate-180')}
                  />
                </button>
                {customEndDate && (
                  <button
                    type="button"
                    onClick={() => setCustomEndDate(undefined)}
                    className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-200 transition-colors"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {endCalOpen && (
                <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
                  <Calendar
                    mode="single"
                    selected={customEndDate}
                    onSelect={(day) => {
                      setCustomEndDate(day);
                      setEndCalOpen(false);
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label
              htmlFor="payments-specialist-filter"
              className="block text-sm font-medium text-gray-700"
            >
              {ka.specialist.title}
            </label>
            <select
              id="payments-specialist-filter"
              value={specialistFilter}
              onChange={(e) => setSpecialistFilter(e.target.value)}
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
          {tab === 'paid' && (
            <div className="space-y-1">
              <label
                htmlFor="payments-method-filter"
                className="block text-sm font-medium text-gray-700"
              >
                {ka.payment.method}
              </label>
              <select
                id="payments-method-filter"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="">{ka.common.all}</option>
                <option value="Cash">{ka.payment.cash}</option>
                <option value="Card">{ka.payment.card}</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-cream-100 rounded-lg p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              tab === t.key
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700',
            )}
          >
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'paid' && (
        <PaidTransactionsList
          startDate={startDate}
          endDate={endDate}
          specialistId={specialistFilter}
          paymentMethod={paymentFilter}
        />
      )}
      {tab === 'analytics' && (
        <AnalyticsTab startDate={startDate} endDate={endDate} specialistId={specialistFilter} />
      )}
    </div>
  );
}
