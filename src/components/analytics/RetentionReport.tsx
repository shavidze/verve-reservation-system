import { Info } from 'lucide-react';
import { SummaryCard } from '~/components/ui/SummaryCard';
import { ka } from '~/i18n/ka';
import type { ClientRetentionResult } from '~/lib/api';
import { formatDateGe } from '~/lib/utils/date';
import { formatPhoneDisplay } from '~/lib/utils/phone';

interface RetentionReportProps {
  data: ClientRetentionResult;
  /** სპეციალისტი ან პროცედურა არჩეულია — მის გარეშე "აღარ მოვიდა" ყოველთვის "1-ჯერ"-ის ტოლია. */
  isFiltered: boolean;
}

function pct(part: number, whole: number): string {
  return whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : '0%';
}

export function RetentionReport({ data, isFiltered }: RetentionReportProps) {
  const { summary, distribution, bySpecialist, lostClients } = data;
  const maxBucket = Math.max(1, ...distribution.map((b) => b.clients));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label={ka.retention.totalClients} value={String(summary.totalClients)} />
        <SummaryCard
          label={ka.retention.oneTime}
          value={String(summary.oneTimeClients)}
          sub={pct(summary.oneTimeClients, summary.totalClients)}
        />
        <SummaryCard
          label={ka.retention.repeat}
          value={String(summary.repeatClients)}
          sub={pct(summary.repeatClients, summary.totalClients)}
          accent
        />
        <SummaryCard
          label={ka.retention.lost}
          value={String(summary.lostClients)}
          sub={`${pct(summary.lostClients, summary.oneTimeClients)} ${ka.retention.ofOneTime} · ${pct(summary.lostClients, summary.totalClients)} ${ka.retention.ofAll}`}
          warning
        />
      </div>

      {!isFiltered && (
        <p className="flex items-start gap-2 text-xs text-gray-500">
          <Info size={14} className="mt-0.5 shrink-0" />
          {ka.retention.lostHint}
        </p>
      )}

      <section className="bg-white rounded-xl border border-cream-200 p-4">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">{ka.retention.distribution}</h2>
        <div className="space-y-2">
          {distribution.map((b) => (
            <div
              key={`${b.visits}-${b.isOrMore}`}
              className="grid grid-cols-[4.5rem_1fr_6rem] items-center gap-3 text-sm"
            >
              <span className="text-gray-600">
                {b.isOrMore
                  ? `${b.visits}${ka.retention.moreThan}`
                  : `${b.visits}-${ka.retention.times}`}
              </span>
              <div className="h-3 bg-cream-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary-500"
                  style={{ width: `${(b.clients / maxBucket) * 100}%` }}
                />
              </div>
              <span className="text-right text-gray-900">
                {b.clients}{' '}
                <span className="text-xs text-gray-400">
                  {pct(b.clients, summary.totalClients)}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {bySpecialist.length > 0 && (
        <section className="bg-white rounded-xl border border-cream-200 p-4">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">{ka.retention.bySpecialist}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-cream-200">
                  <th className="py-2 pr-3 font-medium">{ka.retention.specialist}</th>
                  <th className="py-2 px-3 font-medium text-right">{ka.retention.clients}</th>
                  <th className="py-2 px-3 font-medium text-right">{ka.retention.oneTime}</th>
                  <th className="py-2 px-3 font-medium text-right">{ka.retention.repeat}</th>
                  <th className="py-2 pl-3 font-medium text-right">{ka.retention.lost}</th>
                </tr>
              </thead>
              <tbody>
                {bySpecialist.map((s) => (
                  <tr key={s.specialistId} className="border-b border-cream-100 last:border-0">
                    <td className="py-2 pr-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: s.specialistColor || '#8b6f5c' }}
                        />
                        {s.specialistName}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right">{s.totalClients}</td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {s.oneTimeClients}{' '}
                      <span className="text-xs text-gray-400">
                        {pct(s.oneTimeClients, s.totalClients)}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      {s.repeatClients}{' '}
                      <span className="text-xs text-gray-400">
                        {pct(s.repeatClients, s.totalClients)}
                      </span>
                    </td>
                    <td className="py-2 pl-3 text-right whitespace-nowrap text-red-600">
                      {s.lostClients}{' '}
                      <span className="text-xs text-red-400">
                        {pct(s.lostClients, s.oneTimeClients)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="bg-white rounded-xl border border-cream-200 p-4">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">
          {ka.retention.lostClients} ({lostClients.length})
        </h2>
        {lostClients.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400">{ka.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500 border-b border-cream-200">
                  <th className="py-2 pr-3 font-medium">{ka.retention.client}</th>
                  <th className="py-2 px-3 font-medium">{ka.retention.phone}</th>
                  <th className="py-2 px-3 font-medium">{ka.retention.visit}</th>
                  <th className="py-2 px-3 font-medium">{ka.retention.procedure}</th>
                  <th className="py-2 pl-3 font-medium">{ka.retention.specialist}</th>
                </tr>
              </thead>
              <tbody>
                {lostClients.map((c) => (
                  <tr key={c.clientId} className="border-b border-cream-100 last:border-0">
                    <td className="py-2 pr-3">{c.clientName}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <a href={`tel:${c.clientPhone}`} className="text-primary-600 hover:underline">
                        {formatPhoneDisplay(c.clientPhone)}
                      </a>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">{formatDateGe(c.visitDate)}</td>
                    <td className="py-2 px-3">{c.serviceName}</td>
                    <td className="py-2 pl-3 text-gray-600">{c.specialistName ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
