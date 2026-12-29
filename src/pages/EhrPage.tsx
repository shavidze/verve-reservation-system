import { ChevronRight, ExternalLink } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '~/components/auth/AuthProvider';
import { AccessLog } from '~/components/ehr/AccessLog';
import { DeadlineBadge } from '~/components/ehr/DeadlineBadge';
import { DoctorsEditor } from '~/components/ehr/DoctorsEditor';
import { EhrConnection } from '~/components/ehr/EhrConnection';
import { ServiceCodesEditor } from '~/components/ehr/ServiceCodesEditor';
import { VisitRecordModal } from '~/components/ehr/VisitRecordModal';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { SegmentedControl } from '~/components/ui/SegmentedControl';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type {
  PagedResult,
  VisitRecordListItemDto,
  VisitRecordState,
  VisitRecordSummaryDto,
} from '~/lib/api-client';
import { useDebounce } from '~/lib/hooks/useDebounce';
import { cn } from '~/lib/utils';
import { formatDateGe } from '~/lib/utils/date';
import { EHR_PORTAL_URL } from '~/lib/utils/ehr';

type Tab = 'visits' | 'codes' | 'doctors' | 'log' | 'connection';

export function EhrPage() {
  const { isSuperAdmin } = useAuth();
  const [tab, setTab] = useState<Tab>('visits');
  const [state, setState] = useState<VisitRecordState>('Pending');
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 300);
  const [result, setResult] = useState<PagedResult<VisitRecordListItemDto> | null>(null);
  const [summary, setSummary] = useState<VisitRecordSummaryDto | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const [failed, setFailed] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: version forces a reload after a change
  useEffect(() => {
    let active = true;
    Promise.all([
      api.visitRecords.list({ state, page, search: search.trim() }),
      api.visitRecords.summary(),
    ])
      .then(([list, counts]) => {
        if (!active) return;
        if (list.items.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        setFailed(false);
        setResult(list);
        setSummary(counts);
      })
      .catch((err) => {
        if (!active) return;
        setFailed(true);
        toast.error(err instanceof Error ? err.message : ka.common.error);
      });
    return () => {
      active = false;
    };
  }, [state, page, search, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const closeModal = useCallback(() => setOpenId(null), []);

  const changeState = (next: VisitRecordState) => {
    setState(next);
    setPage(1);
    setResult(null);
  };

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{ka.ehr.title}</h1>
          <p className="text-sm text-gray-500">{ka.ehr.subtitle}</p>
        </div>
        <a
          href={EHR_PORTAL_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-primary-300 px-4 text-sm font-medium text-primary-700 transition-colors hover:bg-cream-50"
        >
          <ExternalLink size={16} />
          {ka.ehr.openPortal}
        </a>
      </div>

      {isSuperAdmin && (
        <SegmentedControl
          name="ehr-tab"
          ariaLabel={ka.ehr.title}
          value={tab}
          onChange={setTab}
          className="max-w-full overflow-x-auto"
          options={[
            { value: 'visits', label: ka.ehr.tabVisits },
            { value: 'codes', label: ka.ehr.tabCodes },
            { value: 'doctors', label: ka.ehr.tabDoctors },
            { value: 'log', label: ka.ehr.tabLog },
            { value: 'connection', label: ka.ehr.tabConnection },
          ]}
        />
      )}

      {tab === 'codes' ? (
        <ServiceCodesEditor />
      ) : tab === 'doctors' ? (
        <DoctorsEditor />
      ) : tab === 'log' ? (
        <AccessLog />
      ) : tab === 'connection' ? (
        <EhrConnection />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <SummaryTile label={ka.ehr.pending} value={summary?.pending} />
            <SummaryTile label={ka.ehr.dueSoon} value={summary?.dueSoon} tone="amber" />
            <SummaryTile label={ka.ehr.overdue} value={summary?.overdue} tone="red" />
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedControl
              name="ehr-state"
              ariaLabel={ka.ehr.tabVisits}
              size="sm"
              value={state}
              onChange={changeState}
              className="max-w-full overflow-x-auto"
              options={[
                { value: 'Pending', label: ka.ehr.pending },
                { value: 'Submitted', label: ka.ehr.submitted },
                { value: 'Exempt', label: ka.ehr.exempt },
              ]}
            />
            <div className="lg:w-72">
              <Input
                id="ehr-search"
                aria-label={ka.ehr.search}
                placeholder={ka.ehr.search}
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          {!result && failed ? (
            <Button variant="outline" onClick={reload}>
              {ka.ehr.retry}
            </Button>
          ) : !result ? (
            <div className="space-y-2">
              <div className="h-20 rounded-xl bg-cream-100 animate-pulse" />
              <div className="h-20 rounded-xl bg-cream-100 animate-pulse" />
            </div>
          ) : result.items.length === 0 ? (
            <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
              {ka.ehr.empty}
            </div>
          ) : (
            <ul className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100 overflow-hidden">
              {result.items.map((visit) => (
                <li key={visit.appointmentId}>
                  <button
                    type="button"
                    onClick={() => setOpenId(visit.appointmentId)}
                    className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-cream-50"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-gray-900">{visit.clientName}</span>
                        {visit.state === 'Pending' && <DeadlineBadge daysLeft={visit.daysLeft} />}
                      </div>
                      <p className="text-sm text-gray-500">
                        {formatDateGe(visit.visitEnd)}
                        {visit.specialistName && ` · ${visit.specialistName}`}
                      </p>
                      <p className="truncate text-sm text-gray-500">
                        {visit.procedures.join(', ')}
                      </p>
                      {visit.state === 'Pending' && (
                        <p
                          className={cn(
                            'text-xs',
                            visit.missing.length > 0 ? 'text-amber-700' : 'text-green-700',
                          )}
                        >
                          {visit.missing.length > 0
                            ? `${ka.ehr.missing}: ${visit.missing.map((f) => ka.ehr.fields[f]).join(', ')}`
                            : ka.ehr.ready}
                        </p>
                      )}
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-gray-300" />
                  </button>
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
        </>
      )}

      {openId !== null && (
        <VisitRecordModal
          key={openId}
          appointmentId={openId}
          onClose={closeModal}
          onChanged={reload}
        />
      )}
    </div>
  );
}

interface SummaryTileProps {
  label: string;
  value: number | undefined;
  tone?: 'amber' | 'red';
}

function SummaryTile({ label, value, tone }: SummaryTileProps) {
  const highlighted = Boolean(value);
  return (
    <div className="bg-white rounded-xl border border-cream-200 p-3 sm:p-4">
      <p
        className={cn(
          'text-2xl font-bold text-gray-900',
          highlighted && tone === 'amber' && 'text-amber-700',
          highlighted && tone === 'red' && 'text-red-600',
        )}
      >
        {value ?? '·'}
      </p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}
