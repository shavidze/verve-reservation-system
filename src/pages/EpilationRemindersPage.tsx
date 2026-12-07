import { Check, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { EPILATION_REMINDERS_CHANGED } from '~/components/layout/NotificationBell';
import { ka } from '~/i18n/ka';
import type { EpilationReminderDto } from '~/lib/api';
import { api } from '~/lib/api';
import { formatDateGe } from '~/lib/utils/date';
import { formatPhoneDisplay } from '~/lib/utils/phone';

export function EpilationRemindersPage() {
  const [reminders, setReminders] = useState<EpilationReminderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<number | null>(null);

  useEffect(() => {
    api.epilationReminders
      .listDue()
      .then(setReminders)
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const markCalled = async (appointmentId: number) => {
    setPendingId(appointmentId);
    try {
      await api.epilationReminders.markCalled(appointmentId);
      setReminders((prev) => prev.filter((r) => r.appointmentId !== appointmentId));
      window.dispatchEvent(new Event(EPILATION_REMINDERS_CHANGED));
      toast.success('მონიშნულია დარეკილად');
    } catch (err) {
      console.error(err);
      toast.error('ვერ მოინიშნა, სცადეთ თავიდან');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{ka.nav.epilationReminders}</h1>
        <p className="text-sm text-gray-500">
          კლიენტები, რომლებსაც განმეორებითი ეპილაცია (ყოველ 21 დღეში) ხვალ უწევთ
        </p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>
      ) : reminders.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          დასარეკი კლიენტი არ არის
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
          {reminders.map((r) => (
            <div
              key={r.appointmentId}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900 truncate">{r.clientName}</p>
                <a
                  href={`tel:${r.clientPhone}`}
                  className="inline-flex items-center gap-1 text-sm text-primary-600 hover:underline"
                >
                  <Phone size={14} />
                  {formatPhoneDisplay(r.clientPhone)}
                </a>
                <p className="text-xs text-gray-400">
                  {r.serviceName}
                  {r.specialistName ? ` · ${r.specialistName}` : ''} · ბოლო ვიზიტი:{' '}
                  {formatDateGe(r.lastVisit)} ({r.daysSinceLastVisit} დღის წინ)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-yellow-600">მოსასვლელია ხვალ</span>
                <button
                  type="button"
                  onClick={() => markCalled(r.appointmentId)}
                  disabled={pendingId === r.appointmentId}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
                >
                  <Check size={16} />
                  დარეკილია
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
