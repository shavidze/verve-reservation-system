import { useMemo } from 'react';
import { ka } from '~/i18n/ka';
import { useSettings } from '~/lib/hooks/useSettings';
import { localize } from '~/lib/terminology';
import type { Specialist } from '~/lib/types';
import { formatTimeGe, toInputDateValue } from '~/lib/utils/date';
import { serviceLabel } from '~/lib/utils/serviceLabel';

const HOUR_HEIGHT = 96; // px per hour
const PX_PER_MIN = HOUR_HEIGHT / 60;

interface CalendarAppointment {
  id: number;
  startTime: string;
  endTime: string;
  status: string;
  paymentMethod: string | null;
  client: { firstName: string; lastName: string };
  service: { name: string; duration: number; description?: string | null };
  specialist?: { id: number; name: string; color: string } | null;
  /** Gross price before any discount. */
  totalPrice?: number;
  /** Discount applied to this appointment; null/undefined when no discount. */
  discountAmount?: number | null;
}

// Format a number as a Lari amount: integer when whole, otherwise 2 decimals.
function formatLari(amount: number): string {
  const fixed = Number.isInteger(amount) ? amount.toString() : amount.toFixed(2);
  return `${fixed} ${ka.common.gel}`;
}

interface DayCalendarProps {
  appointments: CalendarAppointment[];
  specialists: Specialist[];
  date?: string;
  onEventClick?: (appointment: CalendarAppointment, anchorEl: HTMLElement) => void;
  onEventHover?: (appointment: CalendarAppointment, anchorEl: HTMLElement) => void;
  onEventHoverLeave?: () => void;
}

type CardDensity = 'empty' | 'name-only-short' | 'name-only' | 'name-service' | 'name-service-time';

function densityFor(blockHeight: number): CardDensity {
  if (blockHeight < 22) return 'empty';
  if (blockHeight < 32) return 'name-only-short';
  if (blockHeight < 50) return 'name-only';
  if (blockHeight < 70) return 'name-service';
  return 'name-service-time';
}

function timeToMinutes(timeStr: string): number {
  const [h, m] = formatTimeGe(timeStr).split(':').map(Number);
  return h * 60 + m;
}

interface PositionedAppointment {
  apt: CalendarAppointment;
  top: number;
  height: number;
  leftPct: number;
  widthPct: number;
}

// Lay out overlapping appointments side-by-side within a column
function layoutColumn(items: CalendarAppointment[], startHour: number): PositionedAppointment[] {
  const sorted = [...items].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const positioned: (PositionedAppointment & { lane: number })[] = [];
  // Track active lanes with their end-times in minutes
  const laneEnds: number[] = [];

  for (const apt of sorted) {
    const start = timeToMinutes(apt.startTime);
    const end = timeToMinutes(apt.endTime);

    // Find first lane whose end <= start (i.e., available)
    let lane = laneEnds.findIndex((e) => e <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }

    positioned.push({
      apt,
      top: (start - startHour * 60) * PX_PER_MIN,
      // Floor matches the render-side densityFor threshold (22 px) so the
      // sub-22 "empty" band stays consistent end-to-end.
      height: Math.max(22, (end - start) * PX_PER_MIN),
      lane,
      leftPct: 0,
      widthPct: 0,
    });
  }

  // Group into clusters of mutually-overlapping appointments
  // and split width by max simultaneous lanes in cluster
  const clusters: (typeof positioned)[] = [];
  let current: typeof positioned = [];
  let currentMaxEnd = -Infinity;
  for (const p of positioned.sort(
    (a, b) => timeToMinutes(a.apt.startTime) - timeToMinutes(b.apt.startTime),
  )) {
    const start = timeToMinutes(p.apt.startTime);
    if (current.length === 0 || start < currentMaxEnd) {
      current.push(p);
      currentMaxEnd = Math.max(currentMaxEnd, timeToMinutes(p.apt.endTime));
    } else {
      clusters.push(current);
      current = [p];
      currentMaxEnd = timeToMinutes(p.apt.endTime);
    }
  }
  if (current.length > 0) clusters.push(current);

  for (const cluster of clusters) {
    const lanes = Math.max(...cluster.map((c) => c.lane)) + 1;
    for (const c of cluster) {
      c.widthPct = 100 / lanes;
      c.leftPct = c.lane * (100 / lanes);
    }
  }

  return positioned;
}

export function DayCalendar({
  appointments,
  specialists,
  date,
  onEventClick,
  onEventHover,
  onEventHoverLeave,
}: DayCalendarProps) {
  const settings = useSettings();
  const startHour = settings.workStartHour;
  const endHour = settings.workEndHour;
  const totalMinutes = (endHour - startHour) * 60;
  const containerHeight = totalMinutes * PX_PER_MIN;

  const orderedSpecialists = useMemo(
    () => [...specialists].filter((s) => s.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [specialists],
  );

  const nowTopPx = useMemo(() => {
    if (!date) return null;
    if (date !== toInputDateValue(new Date())) return null;
    const now = formatTimeGe(new Date());
    const [h, m] = now.split(':').map(Number);
    const minutes = h * 60 + m;
    if (minutes < startHour * 60 || minutes > endHour * 60) return null;
    return (minutes - startHour * 60) * PX_PER_MIN;
  }, [date, startHour, endHour]);

  // Memo key derived from stable appointment identity, not array reference,
  // so refetches with the same data don't trigger O(n²) overlap recompute.
  const appointmentsKey = useMemo(
    () => appointments.map((a) => `${a.id}:${a.startTime}:${a.endTime}:${a.status}`).join('|'),
    [appointments],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: appointmentsKey replaces appointments
  const layoutBySpecialist = useMemo(() => {
    const m = new Map<number, PositionedAppointment[]>();
    for (const sp of orderedSpecialists) {
      const items = appointments.filter((a) => a.specialist?.id === sp.id);
      m.set(sp.id, layoutColumn(items, startHour));
    }
    return m;
  }, [appointmentsKey, orderedSpecialists, startHour]);

  if (orderedSpecialists.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
        {localize('აქტიური სპეციალისტი არ არის')}
      </div>
    );
  }

  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i);
  const gridCols = `64px repeat(${orderedSpecialists.length}, minmax(0, 1fr))`;

  return (
    <div className="bg-white rounded-xl border border-cream-200 overflow-x-auto">
      <div className="min-w-[640px]">
        {/* Header */}
        <div
          className="grid border-b border-cream-200 bg-white sticky top-0 z-10"
          style={{ gridTemplateColumns: gridCols }}
        >
          <div />
          {orderedSpecialists.map((sp) => (
            <div
              key={sp.id}
              className="px-3 py-2.5 flex items-center gap-1.5 border-l border-cream-100"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: sp.color }}
              />
              <span className="text-sm font-medium text-gray-700 truncate">{sp.name}</span>
            </div>
          ))}
        </div>

        {/* Body */}
        <div
          className="grid relative"
          style={{
            gridTemplateColumns: gridCols,
            height: containerHeight,
          }}
        >
          {appointments.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <p className="text-sm text-gray-400">{ka.calendar.emptyDay}</p>
            </div>
          )}
          {/* Time axis */}
          <div className="relative border-r border-cream-100">
            {hours.slice(0, -1).map((hour) => (
              <div
                key={hour}
                className="absolute right-2 text-xs text-gray-500 tabular-nums"
                style={{ top: (hour - startHour) * 60 * PX_PER_MIN + 3 }}
              >
                {String(hour).padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Specialist columns */}
          {orderedSpecialists.map((sp) => {
            const positioned = layoutBySpecialist.get(sp.id) || [];
            return (
              <div key={sp.id} className="relative border-l border-cream-100">
                {/* Hour gridlines */}
                {hours.map((hour) => (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 border-t border-cream-100/60 pointer-events-none"
                    style={{ top: (hour - startHour) * 60 * PX_PER_MIN }}
                  />
                ))}
                {/* "Now" line */}
                {nowTopPx !== null && (
                  <div
                    className="absolute left-0 right-0 pointer-events-none z-10"
                    style={{ top: nowTopPx }}
                  >
                    <div className="relative h-px bg-red-500">
                      <div className="absolute left-0 top-1/2 w-2 h-2 -translate-x-1 -translate-y-1/2 rounded-full bg-red-500" />
                    </div>
                  </div>
                )}

                {/* Appointments */}
                {positioned.map(({ apt, top, height, leftPct, widthPct }) => {
                  const isCancelled = apt.status === 'CANCELLED';
                  const isNoShow = apt.status === 'NO_SHOW';
                  const isCompleted = apt.status === 'COMPLETED';
                  const bg = isNoShow ? '#fef2f2' : isCompleted ? '#f0fdf4' : '#ffffff';
                  const blockHeight = Math.max(22, height);
                  const density = densityFor(blockHeight);
                  const firstName = apt.client.firstName ?? '';
                  const lastName = apt.client.lastName ?? '';
                  const fullName = `${firstName} ${lastName}`.trim() || '—';
                  const timeLabel = `${formatTimeGe(apt.startTime)}–${formatTimeGe(apt.endTime)}`;
                  const svcLabel = serviceLabel(apt.service);
                  // Price: discount → "net (gross-strikethrough)"; no discount → "total".
                  const gross = apt.totalPrice ?? 0;
                  const discount = apt.discountAmount ?? 0;
                  const hasDiscount = discount > 0 && gross > 0;
                  const net = hasDiscount ? Math.max(0, gross - discount) : gross;
                  const showPrice = gross > 0;
                  const priceLabel = showPrice
                    ? hasDiscount
                      ? `${formatLari(net)} (${formatLari(gross)})`
                      : formatLari(gross)
                    : '';
                  const tooltipText = showPrice
                    ? `${fullName} · ${svcLabel} · ${timeLabel} · ${priceLabel}`
                    : `${fullName} · ${svcLabel} · ${timeLabel}`;
                  const nameClass = `font-medium truncate ${
                    isCancelled ? 'text-gray-500 line-through' : 'text-gray-900'
                  }`;
                  return (
                    <button
                      key={apt.id}
                      type="button"
                      title={tooltipText}
                      onClick={(e) => onEventClick?.(apt, e.currentTarget)}
                      onMouseEnter={(e) => onEventHover?.(apt, e.currentTarget)}
                      onMouseLeave={() => onEventHoverLeave?.()}
                      className="absolute text-left rounded-md border border-cream-200 hover:ring-2 hover:ring-primary-300 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-all overflow-hidden cursor-pointer"
                      style={{
                        top,
                        height: blockHeight,
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                        borderLeftColor: sp.color,
                        borderLeftWidth: 4,
                        opacity: isCancelled ? 0.55 : 1,
                        backgroundColor: bg,
                      }}
                    >
                      {density === 'empty' && null}

                      {density === 'name-only-short' && (
                        <div className="px-2 py-0.5 truncate leading-tight">
                          <span className={`text-[12px] ${nameClass}`}>
                            {firstName || fullName}
                          </span>
                          <span className="text-[12px] text-gray-500">
                            {' · '}
                            {svcLabel}
                          </span>
                        </div>
                      )}

                      {density === 'name-only' && (
                        <div className="px-2 py-1.5 truncate leading-tight">
                          <span className={`text-[13px] ${nameClass}`}>{fullName}</span>
                          <span className="text-[12px] text-gray-500">
                            {' · '}
                            {svcLabel}
                          </span>
                        </div>
                      )}

                      {density === 'name-service' && (
                        <div className="px-2 py-1.5 flex flex-col h-full justify-center">
                          <p className={`text-[13px] ${nameClass}`}>{fullName}</p>
                          <p className="text-[12px] text-gray-500 truncate">{svcLabel}</p>
                          {showPrice && (
                            <p className="text-[11px] tabular-nums truncate">
                              {hasDiscount ? (
                                <>
                                  <span className="text-primary-700 font-medium">
                                    {formatLari(net)}
                                  </span>{' '}
                                  <span className="text-gray-400 line-through">
                                    {formatLari(gross)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-gray-600">{formatLari(gross)}</span>
                              )}
                            </p>
                          )}
                        </div>
                      )}

                      {density === 'name-service-time' && (
                        <div className="px-2 py-1.5 flex flex-col h-full">
                          <p className={`text-[13px] ${nameClass}`}>{fullName}</p>
                          <p className="text-[12px] text-gray-500 truncate">{svcLabel}</p>
                          {showPrice && (
                            <p className="text-[11px] tabular-nums truncate">
                              {hasDiscount ? (
                                <>
                                  <span className="text-primary-700 font-medium">
                                    {formatLari(net)}
                                  </span>{' '}
                                  <span className="text-gray-400 line-through">
                                    {formatLari(gross)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-gray-600">{formatLari(gross)}</span>
                              )}
                            </p>
                          )}
                          <p className="text-[10px] text-gray-400 mt-auto tabular-nums">
                            {timeLabel}
                          </p>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
