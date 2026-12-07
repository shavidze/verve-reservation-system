import { Calendar as CalendarIcon, ChevronDown, Download, Search, Tag, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { StatusBadge } from '~/components/ui/Badge';
import { Button } from '~/components/ui/Button';
import { Calendar } from '~/components/ui/Calendar';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { localize } from '~/lib/terminology';
import type { Appointment, Client, DiscountReport, Service, Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';
import { formatDateGe, formatTimeGe, parseAsUtc, toInputDateValue } from '~/lib/utils/date';
import { formatPhoneDisplay } from '~/lib/utils/phone';

type AppointmentRow = Appointment & {
  client: Client;
  service: Service;
  specialist?: { id: number; name: string; color?: string | null } | null;
};

interface ReportRow {
  id: number;
  date: string;
  firstName: string;
  lastName: string;
  phone: string;
  procedure: string;
  procedureDescription: string | null;
  specialist: string;
  status: string;
  originalPrice: number;
  discountAmount: number;
  discountPercent: number;
  amount: number;
  paymentMethod: string;
}

const STATUS_FILTERS = [
  { value: '', label: 'ყველა' },
  { value: 'SCHEDULED', label: 'დაგეგმილი' },
  { value: 'COMPLETED', label: 'შესრულებული' },
  { value: 'CANCELLED', label: 'გაუქმებული' },
  { value: 'NO_SHOW', label: 'არ გამოცხადდა' },
] as const;

export function ReportsPage() {
  const { isSuperAdmin, loading: authLoading } = useAuth();
  const [dateFrom, setDateFrom] = useState<Date | undefined>(new Date());
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date());
  const [clientQuery, setClientQuery] = useState('');
  const [procedureQuery, setProcedureQuery] = useState('');
  const [specialistFilter, setSpecialistFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('COMPLETED');
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [phoneByClientId, setPhoneByClientId] = useState<Map<number, string>>(new Map());
  const [discountReport, setDiscountReport] = useState<DiscountReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState<'from' | 'to' | null>(null);
  const fromRef = useRef<HTMLDivElement>(null);
  const toRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      const target = e.target as Node;
      if (calendarOpen === 'from' && fromRef.current && !fromRef.current.contains(target)) {
        setCalendarOpen(null);
      }
      if (calendarOpen === 'to' && toRef.current && !toRef.current.contains(target)) {
        setCalendarOpen(null);
      }
    }
    if (calendarOpen) {
      document.addEventListener('mousedown', handler);
      return () => document.removeEventListener('mousedown', handler);
    }
  }, [calendarOpen]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const filters: { startDate?: string; endDate?: string } = {};
      if (dateFrom) filters.startDate = toInputDateValue(dateFrom);
      if (dateTo) filters.endDate = toInputDateValue(dateTo);
      const list = (await api.appointments.list(filters)) as unknown as AppointmentRow[];
      setAppointments(list);

      // Enrich with phones from clients list
      const clients = await api.clients.list();
      const map = new Map<number, string>();
      for (const c of clients) map.set(c.id, c.phone);
      setPhoneByClientId(map);

      // Fetch discount report for the same date range
      if (filters.startDate && filters.endDate) {
        try {
          const report = await api.discounts.report(filters.startDate, filters.endDate);
          setDiscountReport(report);
        } catch {
          setDiscountReport(null);
        }
      } else {
        setDiscountReport(null);
      }
    } finally {
      setLoading(false);
    }
  };

  // Initial load: today's data
  useEffect(() => {
    if (isSuperAdmin) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin]);

  // Load specialists once for the filter dropdown
  useEffect(() => {
    if (!isSuperAdmin) return;
    api.specialists
      .list(false)
      .then((data) => setSpecialists(data as Specialist[]))
      .catch(() => setSpecialists([]));
  }, [isSuperAdmin]);

  const rows = useMemo<ReportRow[]>(() => {
    const cq = clientQuery.trim().toLowerCase();
    const pq = procedureQuery.trim().toLowerCase();
    const sid = specialistFilter ? Number(specialistFilter) : null;

    const normalizeStatus = (s: string) => s.toUpperCase().replace(/_/g, '');

    return appointments
      .filter((a) => {
        if (!statusFilter) return true;
        return normalizeStatus(a.status) === normalizeStatus(statusFilter);
      })
      .filter((a) => {
        if (!cq) return true;
        const full = `${a.client.firstName ?? ''} ${a.client.lastName ?? ''}`.toLowerCase();
        return full.includes(cq);
      })
      .filter((a) => {
        if (!pq) return true;
        const name = (a.service?.name ?? '').toLowerCase();
        const desc = (a.service?.description ?? '').toLowerCase();
        return name.includes(pq) || desc.includes(pq);
      })
      .filter((a) => {
        if (sid === null) return true;
        return a.specialist?.id === sid;
      })
      .map((a) => {
        const originalPrice = a.totalPrice ?? 0;
        const discountAmount = a.discountAmount ?? 0;
        const discountPercent =
          originalPrice > 0 && discountAmount > 0
            ? Math.round((discountAmount / originalPrice) * 100)
            : 0;
        return {
          id: a.id,
          date: a.startTime,
          firstName: a.client.firstName ?? '',
          lastName: a.client.lastName ?? '',
          phone: phoneByClientId.get(a.clientId) ?? '',
          procedure: a.service?.name ?? '',
          procedureDescription: a.service?.description ?? null,
          specialist: a.specialist?.name ?? '',
          status: a.status,
          originalPrice,
          discountAmount,
          discountPercent,
          amount: a.paymentAmount ?? 0,
          paymentMethod: a.paymentMethod ?? '',
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [appointments, clientQuery, procedureQuery, specialistFilter, statusFilter, phoneByClientId]);

  const total = rows.reduce((sum, r) => sum + r.amount, 0);

  const exportCsv = () => {
    const headers = [
      'თარიღი',
      'დრო',
      'სახელი',
      'გვარი',
      'ტელეფონი',
      localize('სპეციალისტი'),
      'სტატუსი',
      'პროცედურა',
      localize('სერვისის აღწერა'),
      'რეალური ფასი (₾)',
      'ფასდაკლება (₾)',
      'ფასდაკლება (%)',
      'გადახდილი (₾)',
      'გადახდის მეთოდი',
    ];

    const statusLabel = (s: string): string => {
      const k = s.toUpperCase().replace(/_/g, '');
      if (k === 'SCHEDULED') return 'დაგეგმილი';
      if (k === 'COMPLETED') return 'შესრულებული';
      if (k === 'CANCELLED') return 'გაუქმებული';
      if (k === 'NOSHOW') return 'არ გამოცხადდა';
      return s;
    };
    const escape = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(escape).join(',')];
    for (const r of rows) {
      const date = formatDateGe(r.date);
      const time = formatTimeGe(r.date);
      const method = r.paymentMethod
        ? r.paymentMethod.toUpperCase().includes('CASH')
          ? 'ნაღდი'
          : 'ბარათით'
        : '';
      lines.push(
        [
          date,
          time,
          r.firstName,
          r.lastName,
          r.phone,
          r.specialist,
          statusLabel(r.status),
          r.procedure,
          r.procedureDescription ?? '',
          r.originalPrice,
          r.discountAmount,
          r.discountPercent,
          r.amount,
          method,
        ]
          .map(escape)
          .join(','),
      );
    }
    // BOM for Excel compatibility
    const csv = `﻿${lines.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const range =
      dateFrom && dateTo && toInputDateValue(dateFrom) === toInputDateValue(dateTo)
        ? toInputDateValue(dateFrom)
        : `${dateFrom ? toInputDateValue(dateFrom) : ''}_${dateTo ? toInputDateValue(dateTo) : ''}`;
    const stamp = new Date().toISOString().replace(/[:T]/g, '-').replace(/\..+$/, '');
    a.href = url;
    a.download = `report_${range || 'all'}_${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  if (!isSuperAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{ka.nav.reports}</h1>
        <Button onClick={exportCsv} disabled={rows.length === 0}>
          <Download size={16} />
          Excel-ში გადმოწერა
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-cream-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Date from */}
          <div className="relative" ref={fromRef}>
            <button
              type="button"
              onClick={() => setCalendarOpen(calendarOpen === 'from' ? null : 'from')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors',
                dateFrom
                  ? 'border-primary-300 bg-primary-50 text-primary-700'
                  : 'border-cream-200 bg-white text-gray-600 hover:bg-cream-50',
              )}
            >
              <CalendarIcon size={14} />
              <span>{dateFrom ? formatDateGe(dateFrom) : 'საიდან'}</span>
              <ChevronDown
                size={12}
                className={cn('transition-transform', calendarOpen === 'from' && 'rotate-180')}
              />
            </button>
            {calendarOpen === 'from' && (
              <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
                <Calendar
                  mode="single"
                  selected={dateFrom}
                  onSelect={(d: Date | undefined) => {
                    setDateFrom(d);
                    setCalendarOpen(null);
                  }}
                />
              </div>
            )}
          </div>

          <span className="text-gray-400">—</span>

          {/* Date to */}
          <div className="relative" ref={toRef}>
            <button
              type="button"
              onClick={() => setCalendarOpen(calendarOpen === 'to' ? null : 'to')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors',
                dateTo
                  ? 'border-primary-300 bg-primary-50 text-primary-700'
                  : 'border-cream-200 bg-white text-gray-600 hover:bg-cream-50',
              )}
            >
              <CalendarIcon size={14} />
              <span>{dateTo ? formatDateGe(dateTo) : 'სადამდე'}</span>
              <ChevronDown
                size={12}
                className={cn('transition-transform', calendarOpen === 'to' && 'rotate-180')}
              />
            </button>
            {calendarOpen === 'to' && (
              <div className="absolute left-0 top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
                <Calendar
                  mode="single"
                  selected={dateTo}
                  onSelect={(d: Date | undefined) => {
                    setDateTo(d);
                    setCalendarOpen(null);
                  }}
                />
              </div>
            )}
          </div>

          {/* Client search */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={clientQuery}
              onChange={(e) => setClientQuery(e.target.value)}
              placeholder="სახელი/გვარი"
              className="w-48 pl-9 pr-8 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300"
            />
            {clientQuery && (
              <button
                type="button"
                onClick={() => setClientQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-100"
                aria-label="გასუფთავება"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Procedure search (name + description) */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={procedureQuery}
              onChange={(e) => setProcedureQuery(e.target.value)}
              placeholder="პროცედურა / აღწერა"
              className="w-52 pl-9 pr-8 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300"
            />
            {procedureQuery && (
              <button
                type="button"
                onClick={() => setProcedureQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-100"
                aria-label="გასუფთავება"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Specialist filter */}
          <select
            value={specialistFilter}
            onChange={(e) => setSpecialistFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300"
          >
            <option value="">{localize('ყველა სპეციალისტი')}</option>
            {specialists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <Button variant="outline" onClick={fetchData} isLoading={loading} className="ml-auto">
            განახლება
          </Button>
        </div>

        {/* Status chips */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-cream-100">
          <span className="text-xs font-medium text-gray-400">სტატუსი</span>
          {STATUS_FILTERS.map((s) => {
            const isActive = statusFilter === s.value;
            return (
              <button
                key={s.value || 'all'}
                type="button"
                onClick={() => setStatusFilter(s.value)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary-500 text-white'
                    : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Discount Analytics Card */}
      {discountReport && discountReport.totalDiscountCount > 0 && (
        <div className="bg-white rounded-xl border border-cream-200 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Tag size={18} className="text-primary-500" />
            <h2 className="text-base font-semibold text-gray-900">{ka.discount.title}</h2>
            <span className="text-sm text-gray-400">
              ({ka.discount.totalDiscounts}:{' '}
              <span className="font-semibold text-primary-700 tabular-nums">
                {discountReport.totalDiscountAmount} ₾
              </span>
              )
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Code-based */}
            <div className="rounded-lg border border-cream-200 bg-cream-50/50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 uppercase tracking-wide">
                  {ka.discount.sourceCode}
                </span>
                <span className="text-xs text-gray-400">{discountReport.codeBasedCount} ცალი</span>
              </div>
              <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                {discountReport.codeBasedAmount}{' '}
                <span className="text-base font-medium text-gray-500">₾</span>
              </p>
            </div>

            {/* Manual */}
            <div className="rounded-lg border border-cream-200 bg-cream-50/50 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 uppercase tracking-wide">
                  {ka.discount.sourceManual}
                </span>
                <span className="text-xs text-gray-400">{discountReport.manualCount} ცალი</span>
              </div>
              <p className="mt-1 text-xl font-bold text-gray-900 tabular-nums">
                {discountReport.manualAmount}{' '}
                <span className="text-base font-medium text-gray-500">₾</span>
              </p>
            </div>
          </div>

          {discountReport.byReason.length > 0 && (
            <div className="pt-2 border-t border-cream-100">
              <p className="text-xs font-medium text-gray-500 mb-2">{ka.discount.byReason}</p>
              <ul className="space-y-1.5">
                {discountReport.byReason.map((r, idx) => {
                  const pct =
                    discountReport.manualAmount > 0
                      ? Math.round((r.totalAmount / discountReport.manualAmount) * 100)
                      : 0;
                  return (
                    <li key={`${r.reason ?? 'none'}-${idx}`} className="text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-gray-700 truncate">
                          {r.reason ?? <em className="text-gray-400">{ka.discount.presetOther}</em>}
                          <span className="ml-1.5 text-xs text-gray-400">({r.count})</span>
                        </span>
                        <span className="font-semibold text-primary-700 tabular-nums whitespace-nowrap">
                          {r.totalAmount} ₾
                        </span>
                      </div>
                      <div className="mt-1 h-1 bg-cream-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-cream-200 overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-gray-400">{ka.common.noData}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-cream-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left px-4 py-3 font-medium">თარიღი</th>
                <th className="text-left px-4 py-3 font-medium">დრო</th>
                <th className="text-left px-4 py-3 font-medium">სახელი/გვარი</th>
                <th className="text-left px-4 py-3 font-medium">ტელეფონი</th>
                <th className="text-left px-4 py-3 font-medium">{localize('სპეციალისტი')}</th>
                <th className="text-left px-4 py-3 font-medium">სტატუსი</th>
                <th className="text-left px-4 py-3 font-medium">პროცედურა</th>
                <th className="text-right px-4 py-3 font-medium">რეალური ფასი</th>
                <th className="text-right px-4 py-3 font-medium">ფასდაკლება</th>
                <th className="text-right px-4 py-3 font-medium">გადახდილი</th>
                <th className="text-left px-4 py-3 font-medium">მეთოდი</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {rows.map((r) => {
                const isCash = r.paymentMethod.toUpperCase().includes('CASH');
                const hasDiscount = r.discountAmount > 0;
                return (
                  <tr key={r.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                      {formatDateGe(parseAsUtc(r.date))}
                    </td>
                    <td className="px-4 py-3 text-gray-500 tabular-nums whitespace-nowrap">
                      {formatTimeGe(r.date)}
                    </td>
                    <td className="px-4 py-3 text-gray-900">
                      {r.firstName} {r.lastName}
                    </td>
                    <td className="px-4 py-3 text-gray-600 tabular-nums">
                      {r.phone ? formatPhoneDisplay(r.phone) : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{r.specialist || '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <div className="flex flex-col">
                        <span>{r.procedure}</span>
                        {r.procedureDescription && (
                          <span className="text-xs text-gray-500 mt-0.5">
                            {r.procedureDescription}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600 tabular-nums">
                      {r.originalPrice} ₾
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {hasDiscount ? (
                        <span className="text-red-600">
                          −{r.discountAmount} ₾
                          <span className="ml-1 text-xs text-gray-400">({r.discountPercent}%)</span>
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-primary-700 tabular-nums">
                      {r.amount > 0 ? `${r.amount} ₾` : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {r.paymentMethod ? (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                            isCash ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700',
                          )}
                        >
                          {isCash ? 'ნაღდი' : 'ბარათით'}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-cream-50 border-t border-cream-200">
              <tr>
                <td colSpan={9} className="px-4 py-3 text-right text-gray-500 text-xs font-medium">
                  ჯამი ({rows.length} ჩანაწერი)
                </td>
                <td className="px-4 py-3 text-right font-bold text-primary-700 tabular-nums">
                  {total} ₾
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
