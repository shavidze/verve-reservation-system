import { useCallback, useEffect, useState } from 'react';
import { ka } from '~/i18n/ka';
import type { SpecialistPerformanceDto } from '~/lib/api';
import { api } from '~/lib/api';

interface SpecialistPerformanceSectionProps {
  startDate: string;
  endDate: string;
}

export function SpecialistPerformanceSection({
  startDate,
  endDate,
}: SpecialistPerformanceSectionProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<SpecialistPerformanceDto[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    api.analytics
      .getSpecialistPerformance({ startDate, endDate })
      .then((items) => setData(items))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [startDate, endDate]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
        {ka.common.noData}
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.totalRevenue));

  return (
    <div className="space-y-4">
      {data.map((spec) => {
        const pct = maxRevenue > 0 ? (spec.totalRevenue / maxRevenue) * 100 : 0;

        return (
          <div
            key={spec.specialistId}
            className="bg-white rounded-xl border border-cream-200 p-4 space-y-3"
          >
            <div className="flex items-center gap-3">
              {spec.specialistColor && (
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: spec.specialistColor }}
                />
              )}
              <h4 className="font-semibold text-gray-900">{spec.specialistName}</h4>
              <span className="ml-auto font-bold text-primary-600">
                {spec.totalRevenue} {ka.common.gel}
              </span>
            </div>

            <div className="h-2 bg-cream-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${pct}%`,
                  backgroundColor: spec.specialistColor || '#8b6f5c',
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-sm">
              <div>
                <p className="text-xs text-gray-400">{ka.analytics.completed}</p>
                <p className="font-medium text-green-600">{spec.completedCount}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">{ka.analytics.cancelled}</p>
                <p className="font-medium text-gray-500">{spec.cancelledCount}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">{ka.analytics.noShow}</p>
                <p className="font-medium text-red-500">{spec.noShowCount}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">{ka.analytics.uniqueClients}</p>
                <p className="font-medium text-gray-900">{spec.uniqueClients}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">{ka.analytics.workingDays}</p>
                <p className="font-medium text-gray-900">{spec.workingDays}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
