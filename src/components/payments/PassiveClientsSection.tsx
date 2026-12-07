import { Clock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ka } from '~/i18n/ka';
import type { PassiveClientDto } from '~/lib/api';
import { api } from '~/lib/api';
import { cn } from '~/lib/utils';
import { formatDateGe } from '~/lib/utils/date';

const INACTIVE_PRESETS = [30, 60, 90] as const;

export function PassiveClientsSection() {
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<PassiveClientDto[]>([]);
  const [inactiveDays, setInactiveDays] = useState<number>(30);

  const load = useCallback(() => {
    setLoading(true);
    api.analytics
      .getPassiveClients(inactiveDays)
      .then((data) => setClients(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [inactiveDays]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {INACTIVE_PRESETS.map((days) => (
          <button
            key={days}
            type="button"
            onClick={() => setInactiveDays(days)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
              inactiveDays === days
                ? 'bg-primary-600 text-white'
                : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
            )}
          >
            {days} დღე
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>
      ) : clients.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.common.noData}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
          {clients.map((client) => (
            <div key={client.clientId} className="flex items-center justify-between p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900 truncate">{client.clientName}</p>
                <p className="text-sm text-gray-500">{client.clientPhone}</p>
                <p className="text-xs text-gray-400">
                  {client.totalAppointments} ვიზიტი · {ka.analytics.lastVisit}:{' '}
                  {formatDateGe(client.lastVisit)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-yellow-600">
                <Clock size={14} />
                <span className="text-sm font-medium">{client.daysSinceLastVisit} დღე</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
