import { Banknote, CreditCard } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { SummaryCard } from '~/components/ui/SummaryCard';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { formatDateGe } from '~/lib/utils/date';

interface PaidTransaction {
  id: number;
  clientName: string;
  specialistName: string | null;
  startTime: string;
  totalAmount: number;
  serviceNames: string;
  paymentMethod: string;
  specialistShareGross: number | null;
  specialistShareNet: number | null;
}

interface PaidTransactionsListProps {
  startDate: string;
  endDate: string;
  specialistId: string;
  paymentMethod: string;
}

export function PaidTransactionsList({
  startDate,
  endDate,
  specialistId,
  paymentMethod,
}: PaidTransactionsListProps) {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PaidTransaction[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    api.payments
      .getPaid({ startDate, endDate, specialistId: specialistId || undefined })
      .then((data) => {
        let filtered = data;
        if (paymentMethod) {
          filtered = data.filter(
            (d) => d.paymentMethod.toUpperCase() === paymentMethod.toUpperCase(),
          );
        }
        setItems(filtered);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [startDate, endDate, specialistId, paymentMethod]);

  useEffect(() => {
    load();
  }, [load]);

  const totalRevenue = items.reduce((sum, i) => sum + i.totalAmount, 0);
  const cashTotal = items
    .filter((i) => i.paymentMethod.toUpperCase() === 'CASH')
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const cardTotal = items
    .filter((i) => i.paymentMethod.toUpperCase() === 'CARD')
    .reduce((sum, i) => sum + i.totalAmount, 0);
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const totalCommissionGross = round2(
    items.reduce((sum, i) => sum + (i.specialistShareGross ?? 0), 0),
  );
  const totalCommissionNet = round2(
    items.reduce((sum, i) => sum + (i.specialistShareNet ?? 0), 0),
  );

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <SummaryCard
          label={ka.report.total}
          value={`${round2(totalRevenue)} ${ka.common.gel}`}
          sub={`${items.length} ${ka.analytics.appointmentCount.toLowerCase()}`}
          accent
        />
        <SummaryCard label="ჯამური საკომისიო" value={`${totalCommissionGross} ${ka.common.gel}`} />
        <SummaryCard
          label="ჯამური საკომისიო (ფასდაკლებით)"
          value={`${totalCommissionNet} ${ka.common.gel}`}
        />
        <SummaryCard label={ka.payment.cash} value={`${round2(cashTotal)} ${ka.common.gel}`} />
        <SummaryCard label={ka.payment.card} value={`${round2(cardTotal)} ${ka.common.gel}`} />
        <SummaryCard label={ka.analytics.appointmentCount} value={String(items.length)} />
      </div>

      <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
        {items.length === 0 ? (
          <div className="p-8 text-center text-gray-400">{ka.common.noData}</div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900 truncate">{item.clientName}</p>
                <p className="text-sm text-gray-500 truncate">
                  {item.serviceNames}
                  {item.specialistName && ` · ${item.specialistName}`}
                </p>
                <p className="text-xs text-gray-400">{formatDateGe(item.startTime)}</p>
                {item.specialistName &&
                  item.specialistShareGross != null &&
                  item.specialistShareGross > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    სპეც. საკომისიო: {round2(item.specialistShareGross)} {ka.common.gel}
                    {item.specialistShareNet != null &&
                      item.specialistShareNet !== item.specialistShareGross && (
                        <span className="text-gray-400">
                          {' '}
                          (ფასდაკლებით: {round2(item.specialistShareNet)} {ka.common.gel})
                        </span>
                      )}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 ml-3">
                {item.paymentMethod.toUpperCase() === 'CASH' ? (
                  <Banknote size={14} className="text-green-500" />
                ) : (
                  <CreditCard size={14} className="text-blue-500" />
                )}
                <span className="font-semibold text-primary-600 whitespace-nowrap">
                  {round2(item.totalAmount)} {ka.common.gel}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
