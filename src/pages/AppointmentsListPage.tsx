import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { StatusBadge } from '~/components/ui/Badge';
import { Button } from '~/components/ui/Button';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { Modal } from '~/components/ui/Modal';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { localize } from '~/lib/terminology';
import type { Appointment, Client, Service, Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';
import { formatDateGe, formatTimeGe, toInputDateValue } from '~/lib/utils/date';

interface SpecialistInfo {
  id: number;
  name: string;
  color: string;
}

type AppointmentWithRelations = Appointment & {
  client: Client;
  service: Service;
  specialist?: SpecialistInfo | null;
};

const STATUSES = ['', 'SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const;
const PAGE_SIZE = 20;

export function AppointmentsListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin, loading: authLoading } = useAuth();

  // Capture the current URL so the detail page can route back here with the
  // exact filter/page state. Recomputed per render — `location.search` is the
  // single source of truth for the active filters.
  const fromHref = `${location.pathname}${location.search}`;

  const [appointments, setAppointments] = useState<AppointmentWithRelations[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters are mirrored into the URL so back-navigation from the detail page
  // restores the exact filtered/paginated view the user came from.
  const [searchParams, setSearchParams] = useSearchParams();

  const [specialistFilter, setSpecialistFilter] = useState(
    () => searchParams.get('specialistId') ?? '',
  );
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') ?? '');
  const [startDate, setStartDate] = useState(() => searchParams.get('startDate') ?? '');
  const [endDate, setEndDate] = useState(() => searchParams.get('endDate') ?? '');
  // Sort: "თარიღი" column (StartTime). Default desc (newest scheduled first).
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(() =>
    searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc',
  );

  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page'));
    return Number.isFinite(p) && p > 0 ? p : 1;
  });
  const [totalCount, setTotalCount] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<AppointmentWithRelations | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [refetchTick, setRefetchTick] = useState(0);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [smsTemplate, setSmsTemplate] = useState<string>('');
  const [smsTemplateLoading, setSmsTemplateLoading] = useState(false);
  const [smsSending, setSmsSending] = useState(false);

  useEffect(() => {
    api.specialists
      .list(false)
      .then((data) => setSpecialists(data as Specialist[]))
      .catch((err) => console.error(err));
  }, []);

  // Reset to page 1 whenever filters or sort change
  // biome-ignore lint/correctness/useExhaustiveDependencies: page state is managed here
  useEffect(() => {
    setPage(1);
  }, [statusFilter, specialistFilter, startDate, endDate, sortDir]);

  const refetch = useCallback(() => {
    setLoading(true);
    const filters: {
      status?: string;
      specialistId?: string;
      startDate?: string;
      endDate?: string;
      sortBy?: 'startTime' | 'createdAt';
      sortDir?: 'asc' | 'desc';
    } = {
      sortBy: 'startTime',
      sortDir,
    };
    if (statusFilter) filters.status = statusFilter;
    if (specialistFilter) filters.specialistId = specialistFilter;
    if (startDate && endDate) {
      filters.startDate = startDate;
      filters.endDate = endDate;
    }

    api.appointments
      .listPaged(filters, page, PAGE_SIZE)
      .then((res) => {
        setAppointments(res.items as AppointmentWithRelations[]);
        setTotalCount(res.totalCount);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [statusFilter, specialistFilter, startDate, endDate, sortDir, page]);

  useEffect(() => {
    refetch();
  }, [refetch, refetchTick]);

  // Mirror filter/sort/page state → URL so the back arrow on the detail page
  // restores this view exactly. `replace: true` avoids flooding history.
  useEffect(() => {
    const next = new URLSearchParams();
    if (statusFilter) next.set('status', statusFilter);
    if (specialistFilter) next.set('specialistId', specialistFilter);
    if (startDate) next.set('startDate', startDate);
    if (endDate) next.set('endDate', endDate);
    if (sortDir !== 'desc') next.set('sortDir', sortDir);
    if (page !== 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [statusFilter, specialistFilter, startDate, endDate, sortDir, page, setSearchParams]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.appointments.delete(deleteTarget.id);
      toast.success('ჯავშანი წაიშალა');
      setDeleteTarget(null);
      setRefetchTick((t) => t + 1);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      toast.error(message || ka.common.error);
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSpecialistFilter('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
  };

  const pageIds = useMemo(() => appointments.map((a) => a.id), [appointments]);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected = pageIds.some((id) => selectedIds.has(id)) && !allPageSelected;

  const toggleOne = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const id of pageIds) next.delete(id);
      } else {
        for (const id of pageIds) next.add(id);
      }
      return next;
    });
  };

  const openSmsModal = async () => {
    if (selectedIds.size === 0) return;
    setSmsModalOpen(true);
    if (smsTemplate) return;
    setSmsTemplateLoading(true);
    try {
      const tpl = await api.sms.getTemplate('DailySweep');
      setSmsTemplate(tpl.template);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      toast.error(message || 'SMS template ვერ ჩაიტვირთა');
      setSmsModalOpen(false);
    } finally {
      setSmsTemplateLoading(false);
    }
  };

  const handleSendReminders = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setSmsSending(true);
    try {
      const res = await api.sms.sendReminders(ids, 'DailySweep');
      const parts = [`გაგზავნილია: ${res.sent}`];
      if (res.failed > 0) parts.push(`ჩაიშალა: ${res.failed}`);
      if (res.skippedNoPhone > 0) parts.push(`ტელეფონის გარეშე: ${res.skippedNoPhone}`);
      if (res.failed > 0 || res.skippedNoPhone > 0) toast(parts.join(' · '));
      else toast.success(parts.join(' · '));
      setSelectedIds(new Set());
      setSmsModalOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      toast.error(message || ka.common.error);
    } finally {
      setSmsSending(false);
    }
  };

  const hasFilters = !!(specialistFilter || statusFilter || startDate || endDate);
  const todayInput = toInputDateValue(new Date());
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const firstShown = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(page * PAGE_SIZE, totalCount);

  if (authLoading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-2xl font-bold text-gray-900">ჯავშნების სია</h1>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <Button size="md" variant="secondary" onClick={openSmsModal}>
              <MessageSquare size={16} />
              რემაინდერის გაგზავნა ({selectedIds.size})
            </Button>
          )}
          <Link to="/appointments/new">
            <Button size="md">
              <Plus size={16} />
              {ka.appointment.new}
            </Button>
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-cream-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="block text-xs font-medium text-gray-500 mb-1">
              {localize('სპეციალისტი')}
            </span>
            <select
              value={specialistFilter}
              onChange={(e) => setSpecialistFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            >
              <option value="">ყველა</option>
              {specialists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-gray-500 mb-1">დან</span>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-gray-500 mb-1">მდე</span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-gray-400">სტატუსი</span>
          {STATUSES.map((s) => {
            const isActive = statusFilter === s;
            return (
              <button
                key={s || 'all'}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary-500 text-white'
                    : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                )}
              >
                {s ? ka.status[s as keyof typeof ka.status] : 'ყველა'}
              </button>
            );
          })}
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasFilters}
            className={cn(
              'ml-auto inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition-colors',
              hasFilters
                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                : 'bg-cream-50 text-gray-300 cursor-not-allowed',
            )}
          >
            <X size={12} />
            ფილტრების გასუფთავება
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-cream-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-gray-400">{ka.common.noData}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-50 text-xs font-medium text-gray-500">
                <tr>
                  <th className="px-3 py-3 w-10">
                    <input
                      type="checkbox"
                      aria-label="ყველას მონიშვნა"
                      className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-400 cursor-pointer"
                      checked={allPageSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = somePageSelected;
                      }}
                      onChange={toggleAllOnPage}
                    />
                  </th>
                  <th className="text-left px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                      className="inline-flex items-center gap-1 hover:text-gray-800"
                      aria-label={`სორტირება თარიღით ${sortDir === 'asc' ? 'კლების' : 'ზრდის'} მიმართულებით`}
                    >
                      <span>თარიღი</span>
                      {sortDir === 'asc' ? (
                        <ArrowUp size={12} className="text-primary-600" />
                      ) : sortDir === 'desc' ? (
                        <ArrowDown size={12} className="text-primary-600" />
                      ) : (
                        <ArrowUpDown size={12} className="text-gray-300" />
                      )}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3">დრო</th>
                  <th className="text-left px-4 py-3">{localize('კლიენტი')}</th>
                  <th className="text-left px-4 py-3">{localize('სერვისი')}</th>
                  <th className="text-left px-4 py-3">{localize('სპეციალისტი')}</th>
                  <th className="text-left px-4 py-3">სტატუსი</th>
                  <th className="text-right px-4 py-3 w-32">მოქმედებები</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {appointments.map((apt) => {
                  const isToday = toInputDateValue(new Date(apt.startTime)) === todayInput;
                  const isSelected = selectedIds.has(apt.id);
                  return (
                    <tr
                      key={apt.id}
                      className={cn('hover:bg-cream-50', isSelected && 'bg-primary-50/40')}
                    >
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          aria-label={`მონიშნე ჯავშანი #${apt.id}`}
                          className="h-4 w-4 rounded border-cream-300 text-primary-600 focus:ring-primary-400 cursor-pointer"
                          checked={isSelected}
                          onChange={() => toggleOne(apt.id)}
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={cn('text-gray-700', isToday && 'font-semibold')}>
                          {formatDateGe(new Date(apt.startTime))}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600 tabular-nums">
                        {formatTimeGe(apt.startTime)}—{formatTimeGe(apt.endTime)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/clients/${apt.client.id}`}
                          className="text-gray-900 hover:text-primary-700 hover:underline"
                        >
                          {apt.client.firstName} {apt.client.lastName}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <div className="flex flex-col">
                          <span>{apt.service.name}</span>
                          {apt.service.description && (
                            <span className="text-xs text-gray-500 mt-0.5">
                              {apt.service.description}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {apt.specialist ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: apt.specialist.color }}
                            />
                            <span className="text-gray-700">{apt.specialist.name}</span>
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={apt.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/appointments/${apt.id}`, { state: { from: fromHref } })
                            }
                            className="p-1.5 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-gray-600"
                            title="ნახვა"
                          >
                            <Eye size={14} />
                          </button>
                          {isSuperAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/appointments/${apt.id}`, { state: { from: fromHref } })
                                }
                                className="p-1.5 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-primary-600"
                                title={ka.common.edit}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(apt)}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
                                title={ka.common.delete}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalCount > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-cream-100 text-xs text-gray-500">
            <span className="tabular-nums">
              {firstShown}–{lastShown} / {totalCount}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-md hover:bg-cream-100 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="წინა გვერდი"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-md hover:bg-cream-100 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="შემდეგი გვერდი"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`წაიშალოს ჯავშანი: ${`${deleteTarget?.client.firstName ?? ''} ${deleteTarget?.client.lastName ?? ''}`.trim()}?`}
        description={ka.confirmDialog.deleteWarning}
        variant="danger"
        isLoading={deleting}
      />

      <Modal
        isOpen={smsModalOpen}
        onClose={() => (smsSending ? undefined : setSmsModalOpen(false))}
        title="SMS რემაინდერის გაგზავნა"
      >
        <div className="space-y-4">
          <div className="text-sm text-gray-600">
            მონიშნულია <span className="font-semibold text-gray-900">{selectedIds.size}</span>{' '}
            ჯავშანი. ქვემოთ ნაჩვენებია SMS-ის ტექსტი (კონკრეტული მნიშვნელობები ჩაანაცვლდება
            გაგზავნისას):
          </div>

          <div className="bg-cream-50 border border-cream-200 rounded-lg p-4">
            {smsTemplateLoading ? (
              <div className="text-sm text-gray-400">{ka.common.loading}</div>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800 leading-relaxed">
                {smsTemplate || '—'}
              </pre>
            )}
          </div>

          <div className="text-xs text-gray-500">
            placeholder-ები: <code className="text-gray-700">{'{clientFirstName}'}</code>,{' '}
            <code className="text-gray-700">{'{date}'}</code>,{' '}
            <code className="text-gray-700">{'{time}'}</code>,{' '}
            <code className="text-gray-700">{'{specialist}'}</code>,{' '}
            <code className="text-gray-700">{'{clinicName}'}</code>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-cream-100">
            <Button
              variant="ghost"
              size="md"
              onClick={() => setSmsModalOpen(false)}
              disabled={smsSending}
            >
              გაუქმება
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSendReminders}
              isLoading={smsSending}
              disabled={smsSending || smsTemplateLoading || !smsTemplate}
            >
              <MessageSquare size={16} />
              გაგზავნა ({selectedIds.size})
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
