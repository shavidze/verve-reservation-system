import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ka } from '~/i18n/ka';
import type { TopClientAppointmentDto, TopClientDto } from '~/lib/api';
import { api } from '~/lib/api';
import { formatDateGe } from '~/lib/utils/date';

interface TopClientsSectionProps {
  startDate: string;
  endDate: string;
}

export function TopClientsSection({ startDate, endDate }: TopClientsSectionProps) {
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<TopClientDto[]>([]);
  const [appointments, setAppointments] = useState<TopClientAppointmentDto[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api.analytics
      .getTopClients({ startDate, endDate })
      .then((data) => {
        setClients(data.clients);
        setAppointments(data.appointments);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [startDate, endDate]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  if (clients.length === 0) {
    return <div className="p-8 text-center text-gray-400">{ka.common.noData}</div>;
  }

  return (
    <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
      {clients.map((client, idx) => {
        const isExpanded = expandedId === client.clientId;
        const clientAppts = appointments.filter((a) => a.clientId === client.clientId);

        return (
          <div key={client.clientId}>
            <button
              type="button"
              onClick={() => setExpandedId(isExpanded ? null : client.clientId)}
              className="w-full flex items-center gap-3 p-4 text-left hover:bg-cream-50 transition-colors"
            >
              <span className="flex items-center justify-center w-7 h-7 rounded-full bg-primary-100 text-primary-700 text-xs font-bold">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900 truncate">{client.clientName}</p>
                <p className="text-sm text-gray-500">
                  {client.appointmentCount} ვიზიტი · {ka.analytics.lastVisit}:{' '}
                  {formatDateGe(client.lastVisit)}
                </p>
              </div>
              <span className="font-semibold text-primary-600 whitespace-nowrap">
                {client.totalRevenue} {ka.common.gel}
              </span>
              {isExpanded ? (
                <ChevronUp size={16} className="text-gray-400" />
              ) : (
                <ChevronDown size={16} className="text-gray-400" />
              )}
            </button>

            {isExpanded && clientAppts.length > 0 && (
              <div className="px-4 pb-4 pl-14 space-y-1">
                {clientAppts.map((appt) => (
                  <div
                    key={appt.appointmentId}
                    className="flex items-center justify-between text-sm py-1.5"
                  >
                    <div className="text-gray-600">
                      <span>{appt.serviceName}</span>
                      {appt.specialistName && (
                        <span className="text-gray-400"> · {appt.specialistName}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400">
                        {formatDateGe(appt.startTime)}
                      </span>
                      <span className="font-medium text-gray-900">
                        {appt.amount} {ka.common.gel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
