/*
 * CalendarView - დროებით გათიშული (ჯავშნების გვერდი იყენებს ამ ფუნქციონალს)
 * TODO: საჭიროების შემთხვევაში აღდგენა
 *
import { Calendar as CalendarIcon, ChevronDown, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '~/components/ui/Badge';
import { Calendar } from '~/components/ui/Calendar';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { cn } from '~/lib/utils';
import { formatDateGe, formatTimeGe, toInputDateValue } from '~/lib/utils/date';
import { serviceLabel } from '~/lib/utils/serviceLabel';

interface CalendarAppointment {
  id: number;
  startTime: string;
  endTime: string;
  status: string;
  paymentMethod: string | null;
  client: { firstName: string; lastName: string };
  service: { name: string; duration: number; description?: string | null };
  specialist?: { id: number; name: string; color: string } | null;
}

function isToday(date: Date): boolean {
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

function getMonthRange(date: Date): { startDate: string; endDate: string } {
  const y = date.getFullYear();
  const m = date.getMonth();
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  return {
    startDate: toInputDateValue(start),
    endDate: toInputDateValue(end),
  };
}

function getDayKey(dateStr: string): string {
  return dateStr.slice(0, 10);
}

export function CalendarView() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [displayMonth, setDisplayMonth] = useState(new Date());
  const [monthAppointments, setMonthAppointments] = useState<CalendarAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);

  const fetchMonth = useCallback((month: Date) => {
    setLoading(true);
    const { startDate, endDate } = getMonthRange(month);
    api.appointments
      .list({ startDate, endDate })
      .then((data) => {
        if (Array.isArray(data)) setMonthAppointments(data as CalendarAppointment[]);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchMonth(displayMonth);
  }, [displayMonth, fetchMonth]);

  const appointmentsByDay = useMemo(() => {
    const map = new Map<string, CalendarAppointment[]>();
    for (const apt of monthAppointments) {
      const key = getDayKey(apt.startTime as unknown as string);
      const list = map.get(key) || [];
      list.push(apt);
      map.set(key, list);
    }
    return map;
  }, [monthAppointments]);

  const bookedDates = useMemo(() => {
    const dates: Date[] = [];
    for (const key of appointmentsByDay.keys()) {
      const [y, m, d] = key.split('-').map(Number);
      dates.push(new Date(y, m - 1, d));
    }
    return dates;
  }, [appointmentsByDay]);

  const selectedDateStr = toInputDateValue(selectedDate);
  const dayAppointments = [...(appointmentsByDay.get(selectedDateStr) || [])].sort(
    (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
  );
  const dayCount = dayAppointments.length;

  const handleDaySelect = (day: Date | undefined) => {
    if (day) {
      setSelectedDate(day);
      setCalendarOpen(false);
    }
  };

  const handleTodayClick = () => {
    const today = new Date();
    setSelectedDate(today);
    setDisplayMonth(today);
    setCalendarOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-cream-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setCalendarOpen((o) => !o)}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-cream-50 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
            <CalendarIcon size={20} className="text-primary-600" />
          </div>
          <div className="flex-1 text-left min-w-0">
            <p className="font-semibold text-gray-900 text-sm">
              {formatDateGe(selectedDate)}
            </p>
            <p className="text-xs text-gray-400">
              {dayCount > 0 ? `${dayCount} ${ka.appointment.title}` : ka.calendar.noAppointments}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!isToday(selectedDate) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTodayClick();
                }}
                className="text-xs text-primary-500 font-medium hover:text-primary-700 transition-colors px-2 py-1 rounded-md hover:bg-primary-50"
              >
                {ka.calendar.today}
              </button>
            )}
            <ChevronDown
              size={18}
              className={cn(
                'text-gray-400 transition-transform duration-300 ease-out',
                calendarOpen && 'rotate-180',
              )}
            />
          </div>
        </button>

        <div
          className="grid transition-[grid-template-rows] duration-300 ease-out"
          style={{ gridTemplateRows: calendarOpen ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <div
              ref={calendarRef}
              className={cn(
                'border-t border-cream-100 px-1 pb-1 transition-opacity duration-300 ease-out',
                calendarOpen ? 'opacity-100' : 'opacity-0',
              )}
            >
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={handleDaySelect}
                month={displayMonth}
                onMonthChange={setDisplayMonth}
                modifiers={{ booked: bookedDates }}
                modifiersClassNames={{ booked: 'rdp-day--booked' }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900">
          {formatDateGe(selectedDate)}
          {isToday(selectedDate) && (
            <span className="ml-2 text-xs font-normal text-primary-400">({ka.calendar.today})</span>
          )}
        </h2>
        <Link
          to={`/appointments/new?date=${selectedDateStr}`}
          className="flex items-center gap-1.5 bg-primary-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-primary-600 transition-colors"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">{ka.appointment.new}</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
        {loading ? (
          <div className="p-6 text-center text-gray-400">{ka.common.loading}</div>
        ) : dayAppointments.length === 0 ? (
          <div className="p-6 text-center text-gray-400">{ka.calendar.noAppointments}</div>
        ) : (
          dayAppointments.map((apt) => (
            <Link
              key={apt.id}
              to={`/appointments/${apt.id}`}
              className="flex items-center gap-3 p-3 sm:p-4 hover:bg-cream-50 transition-colors"
            >
              <div className="w-14 text-center shrink-0">
                <span className="text-sm font-semibold text-primary-600">
                  {formatTimeGe(apt.startTime)}
                </span>
              </div>
              <div
                className="w-1 h-10 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    apt.specialist?.color ||
                    (apt.status === 'SCHEDULED'
                      ? '#60a5fa'
                      : apt.status === 'COMPLETED'
                        ? '#4ade80'
                        : apt.status === 'CANCELLED'
                          ? '#d1d5db'
                          : '#f87171'),
                }}
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">
                  {apt.client.firstName} {apt.client.lastName}
                </p>
                <div className="flex items-center gap-1.5 text-sm text-gray-500 truncate">
                  <span className="truncate" title={serviceLabel(apt.service)}>
                    {serviceLabel(apt.service)}
                  </span>
                  {apt.specialist && (
                    <span className="text-xs text-gray-400 truncate">
                      &middot; {apt.specialist.name}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {apt.status === 'COMPLETED' && !apt.paymentMethod && (
                  <span className="w-2 h-2 rounded-full bg-yellow-400" title="გადაუხდელი" />
                )}
                {apt.paymentMethod && (
                  <span className="text-[10px] text-gray-400 hidden sm:inline">
                    {apt.paymentMethod === 'CASH' || apt.paymentMethod === 'Cash' ? '₾' : '💳'}
                  </span>
                )}
                <span className="text-xs text-gray-400 hidden sm:inline">
                  {apt.service.duration} {ka.service.minutes}
                </span>
                <StatusBadge status={apt.status} />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
*/
