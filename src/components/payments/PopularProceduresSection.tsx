import { useCallback, useEffect, useState } from 'react';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';

interface ProcedureReport {
  serviceId: number;
  serviceName: string;
  count: number;
  totalRevenue: number;
  avgDuration: number;
}

interface PopularProceduresSectionProps {
  startDate: string;
  endDate: string;
  specialistId: string;
}

export function PopularProceduresSection({
  startDate,
  endDate,
  specialistId,
}: PopularProceduresSectionProps) {
  const [loading, setLoading] = useState(true);
  const [procedures, setProcedures] = useState<ProcedureReport[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    api.reports
      .get({
        type: 'procedures',
        startDate,
        endDate,
        specialistId: specialistId || undefined,
      })
      .then((data) => {
        const items = data as ProcedureReport[];
        if (Array.isArray(items)) setProcedures(items);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [startDate, endDate, specialistId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  if (procedures.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
        {ka.common.noData}
      </div>
    );
  }

  const maxCount = Math.max(...procedures.map((p) => p.count));

  return (
    <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
      {procedures.map((p) => {
        const pct = maxCount > 0 ? (p.count / maxCount) * 100 : 0;
        return (
          <div key={p.serviceId} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900">{p.serviceName}</p>
                <p className="text-sm text-gray-500">
                  {p.count} {ka.analytics.procedureCount.toLowerCase()} · {ka.analytics.avgDuration}
                  : {p.avgDuration} {ka.analytics.minutes}
                </p>
              </div>
              <span className="font-semibold text-primary-600">
                {p.totalRevenue} {ka.common.gel}
              </span>
            </div>
            <div className="h-2 bg-cream-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 rounded-full transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
