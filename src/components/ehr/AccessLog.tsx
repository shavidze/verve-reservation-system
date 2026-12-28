import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { SegmentedControl } from '~/components/ui/SegmentedControl';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { PagedResult, VisitRecordAccessLogDto } from '~/lib/api-client';
import { formatDateTimeGe } from '~/lib/utils/date';

type Filter = 'all' | 'changes';

/** Whose data the entry is about. Empty when a whole list was opened. */
function entrySubject(entry: VisitRecordAccessLogDto): string {
  if (entry.action === 'DoctorsViewed') return '';
  if (entry.action === 'DoctorSaved') {
    return (
      entry.specialistName ??
      ka.ehr.logDeletedDoctor.replace('{id}', String(entry.specialistId ?? ''))
    );
  }
  return entry.clientName ?? ka.ehr.logDeletedClient.replace('{id}', String(entry.clientId ?? ''));
}

export function AccessLog() {
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PagedResult<VisitRecordAccessLogDto> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt forces a retry
  useEffect(() => {
    let active = true;
    setFailed(false);
    api.visitRecords
      .accessLog({ page, changesOnly: filter === 'changes' })
      .then((log) => active && setResult(log))
      .catch((err) => {
        if (!active) return;
        setFailed(true);
        toast.error(err instanceof Error ? err.message : ka.common.error);
      });
    return () => {
      active = false;
    };
  }, [page, filter, attempt]);

  const changeFilter = (next: Filter) => {
    setFilter(next);
    setPage(1);
    setResult(null);
  };

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500">{ka.ehr.logHint}</p>
      <SegmentedControl
        name="ehr-log-filter"
        ariaLabel={ka.ehr.tabLog}
        size="sm"
        value={filter}
        onChange={changeFilter}
        options={[
          { value: 'all', label: ka.ehr.logAll },
          { value: 'changes', label: ka.ehr.logChanges },
        ]}
      />

      {failed ? (
        <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
          {ka.ehr.retry}
        </Button>
      ) : !result ? (
        <div className="h-40 rounded-xl bg-cream-100 animate-pulse" />
      ) : result.items.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.ehr.logEmpty}
        </div>
      ) : (
        <ul className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
          {result.items.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  {ka.ehr.logActions[entry.action]}
                </p>
                <p className="text-sm text-gray-500">
                  {entrySubject(entry)}
                  {entry.visitStart &&
                    ` · ${ka.ehr.logVisit}: ${formatDateTimeGe(entry.visitStart)}`}
                </p>
              </div>
              <p className="shrink-0 text-xs text-gray-500">
                {entry.userName} · {formatDateTimeGe(entry.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {ka.common.back}
          </Button>
          <span className="text-sm text-gray-500">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            {ka.common.next}
          </Button>
        </div>
      )}
    </div>
  );
}
