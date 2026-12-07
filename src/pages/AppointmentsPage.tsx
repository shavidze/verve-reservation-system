import { Calendar as CalendarIcon, ChevronDown, Plus, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DayCalendar } from '~/components/calendar/DayCalendar';
import { QuickInfoPopover } from '~/components/calendar/QuickInfoPopover';
import { StatusBadge } from '~/components/ui/Badge';
import { Button } from '~/components/ui/Button';
import { Calendar } from '~/components/ui/Calendar';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { Appointment, Client, Service, Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';
import {
  formatDateGe,
  formatDateShort,
  formatTimeDateCompact,
  formatTimeGe,
  toInputDateValue,
} from '~/lib/utils/date';
import { serviceLabel } from '~/lib/utils/serviceLabel';

interface SpecialistInfo {
  id: number;
  name: string;
  color: string;
}

type AppointmentWithRelations = Appointment & {
  client: Client;
  service: Service;
  specialist?: SpecialistInfo | null;
};

export function AppointmentsPage() {
  // Filters are mirrored into the URL (?status=, ?specialistId=, ?date=YYYY-MM-DD)
  // so back-navigation from the detail page lands on the same filtered view.
  const [searchParams, setSearchParams] = useSearchParams();

  const [appointments, setAppointments] = useState<AppointmentWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') ?? '');
  const [specialistFilter, setSpecialistFilter] = useState(
    () => searchParams.get('specialistId') ?? '',
  );
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  // dateFilter has three URL forms: `date=YYYY-MM-DD` (a specific day),
  // `date=all` (no day — explicit "all upcoming" mode), or no param at all
  // (first app load → today). The `all` sentinel is what lets back-nav from
  // the detail page preserve a cleared date instead of snapping to today.
  const [dateFilter, setDateFilter] = useState<Date | undefined>(() => {
    const param = searchParams.get('date');
    if (param === 'all') return undefined;
    if (param) {
      const d = new Date(`${param}T00:00:00`);
      if (!Number.isNaN(d.getTime())) return d;
    }
    return new Date();
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [popover, setPopover] = useState<{
    appointment: AppointmentWithRelations;
    anchorEl: HTMLElement;
  } | null>(null);
  const [refetchTick, setRefetchTick] = useState(0);

  // Load specialists
  useEffect(() => {
    api.specialists
      .list()
      .then(setSpecialists)
      .catch((err) => console.error(err));
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCalendarOpen(false);
      }
    }
    if (calendarOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [calendarOpen]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refetchTick intentionally triggers re-fetch on mutation
  useEffect(() => {
    setLoading(true);
    const filters: Record<string, string> = {};
    if (statusFilter) filters.status = statusFilter;
    if (dateFilter) filters.date = toInputDateValue(dateFilter);
    if (specialistFilter) filters.specialistId = specialistFilter;

    api.appointments
      .list(filters)
      .then((data) => {
        let items = data as AppointmentWithRelations[];
        if (statusFilter) {
          items = items.filter((a) => a.status === statusFilter);
        }
        // For "Scheduled" without a specific date, show only appointments
        // from tomorrow onwards (Tbilisi midnight). Today's are shown via "დღევანდელი".
        if (statusFilter === 'SCHEDULED' && !dateFilter) {
          const t = new Date();
          t.setDate(t.getDate() + 1);
          const tomorrowMidnight = new Date(`${toInputDateValue(t)}T00:00:00+04:00`).getTime();
          items = items.filter((a) => new Date(a.startTime).getTime() >= tomorrowMidnight);
        }
        const sorted = [...items].sort(
          (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
        );
        setAppointments(sorted);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [statusFilter, dateFilter, specialistFilter, refetchTick]);

  // Mirror filter state → URL so the back arrow on the detail page restores
  // this exact view. `replace: true` keeps history clean (one entry per page,
  // not one per keystroke). `date=all` is the explicit "no day" marker so the
  // cleared-date state survives back-navigation instead of being interpreted
  // as "first load, default to today".
  useEffect(() => {
    const next = new URLSearchParams();
    if (statusFilter) next.set('status', statusFilter);
    if (specialistFilter) next.set('specialistId', specialistFilter);
    next.set('date', dateFilter ? toInputDateValue(dateFilter) : 'all');
    setSearchParams(next, { replace: true });
  }, [statusFilter, specialistFilter, dateFilter, setSearchParams]);

  // Anchor staleness guard — close popover when filters change.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional — close on filter change
  useEffect(() => {
    setPopover(null);
  }, [statusFilter, dateFilter, specialistFilter]);

  const handleEventClick = useCallback((apt: AppointmentWithRelations, anchorEl: HTMLElement) => {
    setPopover({ appointment: apt, anchorEl });
  }, []);

  // Hover-driven popover: 250ms delay before opening, cancelled if the cursor
  // leaves the row before the timer fires. Once open, `useDismiss` inside the
  // Popover handles closing (outside click / Escape) — we don't auto-close on
  // mouseleave so the user can move the cursor into the popover to act on it.
  const hoverTimerRef = useRef<number | null>(null);
  const handleEventHover = useCallback(
    (apt: AppointmentWithRelations, anchorEl: HTMLElement) => {
      if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = window.setTimeout(() => {
        setPopover({ appointment: apt, anchorEl });
        hoverTimerRef.current = null;
      }, 250);
    },
    [],
  );
  const handleEventHoverLeave = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);
  useEffect(() => () => {
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
  }, []);

  const handlePopoverMutate = useCallback(() => {
    setRefetchTick((t) => t + 1);
  }, []);

  const handleDateSelect = (day: Date | undefined) => {
    setDateFilter(day);
    setCalendarOpen(false);
  };

  const clearDate = () => {
    setDateFilter(undefined);
    setCalendarOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{ka.appointment.list}</h1>
        <Link to="/appointments/new">
          <Button size="md">
            <Plus size={16} />
            {ka.appointment.new}
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-cream-200 p-4 space-y-3">
        {/* Status row */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-gray-400 shrink-0 mr-1">სტატუსი</span>
          {(() => {
            const today = new Date();
            const isTodaySelected =
              !!dateFilter &&
              toInputDateValue(dateFilter) === toInputDateValue(today) &&
              statusFilter === '';
            return (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('');
                  setDateFilter(today);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                  isTodaySelected
                    ? 'bg-primary-500 text-white'
                    : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                )}
              >
                დღევანდელი
              </button>
            );
          })()}
          {['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', ''].map((status) => {
            const isAll = status === '';
            const isActive = isAll
              ? statusFilter === '' && !dateFilter
              : statusFilter === status && !dateFilter;
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setDateFilter(undefined);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary-500 text-white'
                    : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                )}
              >
                {status ? ka.status[status as keyof typeof ka.status] : 'ყველა'}
              </button>
            );
          })}

          {/* Date filter with Calendar dropdown */}
          <div className="ml-auto relative" ref={dropdownRef}>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarOpen((o) => !o)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                  dateFilter
                    ? 'bg-primary-500 text-white'
                    : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                )}
              >
                <CalendarIcon size={14} />
                {dateFilter ? <span>{formatDateGe(dateFilter)}</span> : 'თარიღი'}
                <ChevronDown
                  size={12}
                  className={cn('transition-transform', calendarOpen && 'rotate-180')}
                />
              </button>
              {dateFilter && (
                <button
                  type="button"
                  onClick={clearDate}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-200 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Calendar dropdown */}
            {calendarOpen && (
              <div className="absolute right-0 top-full mt-2 z-50 bg-white rounded-xl border border-cream-200 shadow-lg">
                <Calendar mode="single" selected={dateFilter} onSelect={handleDateSelect} />
              </div>
            )}
          </div>
        </div>

        {/* Specialist row */}
        {specialists.length > 0 && (
          <>
            <div className="border-t border-cream-100" />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-400 shrink-0 mr-1">
                {ka.specialist.title}
              </span>
              <button
                type="button"
                onClick={() => setSpecialistFilter('')}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                  specialistFilter === ''
                    ? 'bg-primary-500 text-white'
                    : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                )}
              >
                {ka.specialist.all}
              </button>
              {specialists.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSpecialistFilter(String(s.id))}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
                    specialistFilter === String(s.id)
                      ? 'text-white'
                      : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                  )}
                  style={
                    specialistFilter === String(s.id) ? { backgroundColor: s.color } : undefined
                  }
                >
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Layout: Teams-style day calendar when a date is selected, list otherwise */}
      {loading ? (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.common.loading}
        </div>
      ) : dateFilter ? (
        <DayCalendar
          appointments={appointments}
          specialists={
            specialistFilter
              ? specialists.filter((s) => String(s.id) === specialistFilter)
              : specialists
          }
          date={dateFilter ? toInputDateValue(dateFilter) : undefined}
          onEventClick={(apt, el) => handleEventClick(apt as AppointmentWithRelations, el)}
          onEventHover={(apt, el) => handleEventHover(apt as AppointmentWithRelations, el)}
          onEventHoverLeave={handleEventHoverLeave}
        />
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.common.noData}
        </div>
      ) : specialistFilter === '' ? (
        <SpecialistGrid
          appointments={appointments}
          specialists={specialists}
          onEventClick={handleEventClick}
          onEventHover={handleEventHover}
          onEventHoverLeave={handleEventHoverLeave}
        />
      ) : (
        <AppointmentsFlatList
          appointments={appointments}
          onEventClick={handleEventClick}
          onEventHover={handleEventHover}
          onEventHoverLeave={handleEventHoverLeave}
        />
      )}

      <QuickInfoPopover
        appointment={popover?.appointment ?? null}
        anchor={popover?.anchorEl ?? null}
        open={!!popover}
        onClose={() => setPopover(null)}
        onMutate={handlePopoverMutate}
      />
    </div>
  );
}

interface FlatListProps {
  appointments: AppointmentWithRelations[];
  onEventClick: (apt: AppointmentWithRelations, anchorEl: HTMLElement) => void;
  onEventHover: (apt: AppointmentWithRelations, anchorEl: HTMLElement) => void;
  onEventHoverLeave: () => void;
}

function AppointmentsFlatList({
  appointments,
  onEventClick,
  onEventHover,
  onEventHoverLeave,
}: FlatListProps) {
  return (
    <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
      {appointments.map((apt) => (
        <button
          key={apt.id}
          type="button"
          onClick={(e) => onEventClick(apt, e.currentTarget)}
          onMouseEnter={(e) => onEventHover(apt, e.currentTarget)}
          onMouseLeave={onEventHoverLeave}
          className="w-full text-left flex items-center justify-between p-4 hover:bg-cream-50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            {apt.specialist && (
              <div
                className="w-1 h-10 rounded-full shrink-0"
                style={{ backgroundColor: apt.specialist.color }}
              />
            )}
            <div className="min-w-0">
              <p className="font-medium text-gray-900">
                {apt.client.firstName} {apt.client.lastName}
              </p>
              <p className="text-sm text-gray-500">
                {serviceLabel(apt.service)}
                {apt.specialist && (
                  <span className="text-gray-400"> &middot; {apt.specialist.name}</span>
                )}{' '}
                &middot; {formatTimeGe(apt.startTime)}, {formatDateShort(apt.startTime)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {(() => {
              const gross = apt.totalPrice ?? 0;
              const discount = apt.discountAmount ?? 0;
              if (gross <= 0) return null;
              const hasDiscount = discount > 0;
              const net = hasDiscount ? Math.max(0, gross - discount) : gross;
              return (
                <span className="text-sm tabular-nums" title={hasDiscount ? `ფასდაკლება: ${discount} ₾` : undefined}>
                  {hasDiscount ? (
                    <>
                      <span className="font-semibold text-primary-700">{net} ₾</span>{' '}
                      <span className="text-xs text-gray-400 line-through">{gross} ₾</span>
                    </>
                  ) : (
                    <span className="font-semibold text-gray-700">{gross} ₾</span>
                  )}
                </span>
              );
            })()}
            <span className="text-xs text-gray-400 tabular-nums" title="რეგისტრაციის დრო">
              {formatTimeDateCompact(apt.createdAt)}
            </span>
            {apt.status === 'COMPLETED' && !apt.paymentMethod && (
              <span className="w-2 h-2 rounded-full bg-yellow-400" title="გადაუხდელი" />
            )}
            <StatusBadge status={apt.status} />
          </div>
        </button>
      ))}
    </div>
  );
}

interface SpecialistGridProps {
  appointments: AppointmentWithRelations[];
  specialists: Specialist[];
  onEventClick: (apt: AppointmentWithRelations, anchorEl: HTMLElement) => void;
  onEventHover: (apt: AppointmentWithRelations, anchorEl: HTMLElement) => void;
  onEventHoverLeave: () => void;
}

function SpecialistGrid({
  appointments,
  specialists,
  onEventClick,
  onEventHover,
  onEventHoverLeave,
}: SpecialistGridProps) {
  const orderedSpecialists = [...specialists]
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Group: time slot → specialist id → appointments
  const slotMap = new Map<string, Map<number, AppointmentWithRelations[]>>();
  for (const apt of appointments) {
    if (!apt.specialist) continue;
    const slot = slotMap.get(apt.startTime) ?? new Map<number, AppointmentWithRelations[]>();
    const list = slot.get(apt.specialist.id) ?? [];
    list.push(apt);
    slot.set(apt.specialist.id, list);
    slotMap.set(apt.startTime, slot);
  }

  const rows = Array.from(slotMap.entries()).sort(
    ([a], [b]) => new Date(b).getTime() - new Date(a).getTime(),
  );

  if (orderedSpecialists.length === 0 || rows.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
        {ka.common.noData}
      </div>
    );
  }

  const gridCols = `100px repeat(${orderedSpecialists.length}, minmax(0, 1fr))`;

  return (
    <div className="bg-white rounded-xl border border-cream-200 overflow-x-auto">
      <div className="min-w-[640px]">
        {/* Header row */}
        <div className="grid border-b border-cream-200" style={{ gridTemplateColumns: gridCols }}>
          <div className="px-3 py-2 text-xs font-medium text-gray-400">დრო</div>
          {orderedSpecialists.map((sp) => (
            <div
              key={sp.id}
              className="px-3 py-2 flex items-center gap-1.5 border-l border-cream-100"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: sp.color }}
              />
              <span className="text-sm font-medium text-gray-700 truncate">{sp.name}</span>
            </div>
          ))}
        </div>

        {/* Data rows */}
        {rows.map(([time, perSpecialist]) => (
          <div
            key={time}
            className="grid border-b border-cream-100 last:border-b-0"
            style={{ gridTemplateColumns: gridCols }}
          >
            <div className="px-3 py-3 text-xs text-gray-500 tabular-nums">
              <div className="font-medium text-gray-700">{formatTimeGe(time)}</div>
              <div className="text-gray-400">{formatDateShort(time)}</div>
            </div>
            {orderedSpecialists.map((sp) => (
              <div key={sp.id} className="px-2 py-2 border-l border-cream-100 space-y-1">
                {(perSpecialist.get(sp.id) ?? []).map((apt) => (
                  <button
                    key={apt.id}
                    type="button"
                    onClick={(e) => onEventClick(apt, e.currentTarget)}
                    onMouseEnter={(e) => onEventHover(apt, e.currentTarget)}
                    onMouseLeave={onEventHoverLeave}
                    className="block w-full text-left rounded-lg border border-cream-200 hover:bg-cream-50 transition-colors p-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 text-sm truncate">
                          {apt.client.firstName} {apt.client.lastName}
                        </p>
                        <p
                          className="text-xs text-gray-500 truncate"
                          title={serviceLabel(apt.service)}
                        >
                          {serviceLabel(apt.service)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {apt.status === 'COMPLETED' && !apt.paymentMethod && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-yellow-400"
                            title="გადაუხდელი"
                          />
                        )}
                        <StatusBadge status={apt.status} />
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 tabular-nums mt-1">
                      {formatTimeDateCompact(apt.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
