import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '~/components/auth/AuthProvider';
import { WorkingDatesPicker } from '~/components/specialists/WorkingDatesPicker';
import { Button } from '~/components/ui/Button';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { Input } from '~/components/ui/Input';
import { Modal } from '~/components/ui/Modal';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { localize } from '~/lib/terminology';
import type { Service, Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';

const DEFAULT_FORM = {
  firstName: '',
  lastName: '',
  phone: '',
  specialty: '',
  color: '#8b6f5c',
  sortOrder: '0',
  commissionRate: '0',
  isActive: true,
  workingDates: [] as string[],
  serviceIds: [] as number[],
};

export function SpecialistsPage() {
  const { isSuperAdmin } = useAuth();
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Specialist | null>(null);
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Specialist | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceGenderFilter, setServiceGenderFilter] = useState<
    'all' | 'unisex' | 'female' | 'male'
  >('all');
  const [showOnlySelectedServices, setShowOnlySelectedServices] = useState(false);

  const loadSpecialists = useCallback(() => {
    api.specialists
      .list(false)
      .then((data) => setSpecialists(data as Specialist[]))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadSpecialists();
    api.services
      .list()
      .then((data) => setServices(data as Service[]))
      .catch((err) => console.error(err));
  }, [loadSpecialists]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...DEFAULT_FORM, serviceIds: [], workingDates: [] });
    setServiceSearch('');
    setServiceGenderFilter('all');
    setShowOnlySelectedServices(false);
    setShowModal(true);
  };

  const openEdit = async (sp: Specialist) => {
    setEditing(sp);
    try {
      const detail = await api.specialists.get(sp.id);
      setForm({
        firstName: detail.firstName,
        lastName: detail.lastName,
        phone: detail.phone,
        specialty: detail.specialty ?? '',
        color: detail.color,
        sortOrder: String(detail.sortOrder),
        commissionRate: String(detail.commissionRate),
        isActive: detail.isActive,
        workingDates: detail.workingDates ?? [],
        serviceIds: detail.services.map((s) => s.id),
      });
      setServiceSearch('');
      setServiceGenderFilter('all');
      setShowOnlySelectedServices(true);
      setShowModal(true);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  const toggleService = (id: number) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(id)
        ? prev.serviceIds.filter((sid) => sid !== id)
        : [...prev.serviceIds, id],
    }));
  };

  const copyServicesFrom = async (sourceId: number, mode: 'replace' | 'append') => {
    try {
      const detail = await api.specialists.get(sourceId);
      const ids = detail.services.map((s) => s.id);
      if (ids.length === 0) {
        toast.error(localize('ამ სპეციალისტს სერვისები არ აქვს'));
        return;
      }
      setForm((prev) => ({
        ...prev,
        serviceIds: mode === 'replace' ? ids : Array.from(new Set([...prev.serviceIds, ...ids])),
      }));
      toast.success(
        localize(
          `${detail.name}-ისგან ${ids.length} სერვისი ${mode === 'replace' ? 'გადმოტანილია' : 'დამატებულია'}`,
        ),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      toast.error(message || ka.common.error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.firstName.trim()) {
      toast.error('სახელი სავალდებულოა');
      return;
    }
    if (!form.lastName.trim()) {
      toast.error('გვარი სავალდებულოა');
      return;
    }
    if (!form.phone.trim()) {
      toast.error('ტელეფონი სავალდებულოა');
      return;
    }

    setSubmitting(true);
    try {
      if (editing) {
        await api.specialists.update(editing.id, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          specialty: form.specialty.trim() || null,
          color: form.color,
          sortOrder: Number(form.sortOrder) || 0,
          commissionRate: Number(form.commissionRate) || 0,
          isActive: form.isActive,
          workingDates: form.workingDates,
          serviceIds: form.serviceIds,
        });
      } else {
        await api.specialists.create({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phone: form.phone.trim(),
          specialty: form.specialty.trim() || null,
          color: form.color,
          sortOrder: Number(form.sortOrder) || 0,
          commissionRate: Number(form.commissionRate) || 0,
          workingDates: form.workingDates,
          serviceIds: form.serviceIds,
        });
      }

      toast.success(editing ? localize('სპეციალისტი განახლდა') : localize('სპეციალისტი შეიქმნა'));
      setShowModal(false);
      loadSpecialists();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      toast.error(message || ka.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.specialists.delete(deleteTarget.id);
      toast.success(localize('სპეციალისტი წაიშალა'));
      setDeleteTarget(null);
      setShowModal(false);
      loadSpecialists();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      toast.error(message || ka.common.error);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">{ka.specialist.list}</h1>
        {isSuperAdmin && (
          <Button onClick={openNew}>
            <Plus size={16} />
            {ka.common.add}
          </Button>
        )}
      </div>

      {!loading && specialists.length === 0 && (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.common.noData}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? ['a', 'b', 'c', 'd', 'e', 'f'].map((k) => (
              <div key={`skeleton-${k}`} className="h-32 bg-cream-100 rounded-xl animate-pulse" />
            ))
          : specialists.map((sp) => {
              const todayIso = new Date().toISOString().slice(0, 10);
              const upcoming = (sp.workingDates ?? []).filter((d) => d >= todayIso);
              return (
                <div
                  key={sp.id}
                  className={cn(
                    'bg-white rounded-xl border border-cream-200 p-4 space-y-3',
                    !sp.isActive && 'opacity-60',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: sp.color }}
                      />
                      <h3 className="font-semibold text-gray-900 truncate">{sp.name}</h3>
                    </div>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => openEdit(sp)}
                        className="p-1.5 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-gray-600 shrink-0"
                        aria-label={ka.common.edit}
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                  </div>
                  {sp.specialty && <p className="text-sm text-gray-500">{sp.specialty}</p>}
                  {sp.phone && <p className="text-xs text-gray-400">{sp.phone}</p>}

                  <p className="text-xs text-gray-500">
                    სამუშაო თარიღები:{' '}
                    <span className="font-medium text-gray-700">{upcoming.length}</span>
                    {upcoming.length > 0 && (
                      <span className="text-gray-400"> (შემდეგი: {upcoming[0]})</span>
                    )}
                  </p>

                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        'text-xs px-2 py-1 rounded-full',
                        sp.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500',
                      )}
                    >
                      {sp.isActive ? 'აქტიური' : 'არააქტიური'}
                    </span>
                  </div>
                </div>
              );
            })}
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={
          editing ? `${ka.common.edit}: ${editing.name}` : `${ka.common.add} ${ka.specialist.title}`
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="სახელი"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              required
            />
            <Input
              label="გვარი"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              required
            />
          </div>
          <Input
            label="ტელეფონი"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <Input
            label="სპეციალობა"
            value={form.specialty}
            onChange={(e) => setForm({ ...form, specialty: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">ფერი</span>
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="w-full h-10 rounded-lg border border-cream-200 cursor-pointer"
              />
            </label>
            <Input
              label="რიგი"
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
            />
          </div>

          <Input
            label="საკომისიო (%)"
            type="number"
            min={0}
            max={100}
            step={0.01}
            value={form.commissionRate}
            onChange={(e) => setForm({ ...form, commissionRate: e.target.value })}
          />

          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">სამუშაო თარიღები</p>
            <p className="text-xs text-gray-400 mb-2">
              თუ არცერთ თარიღს არ მონიშნავთ, ჯავშანი ნებისმიერ დღეს შეიძლება.
            </p>
            <WorkingDatesPicker
              value={form.workingDates}
              onChange={(dates) => setForm({ ...form, workingDates: dates })}
            />
          </div>

          {services.length > 0 &&
            (() => {
              const q = serviceSearch.trim().toLowerCase();
              const filteredServices = services.filter((sv) => {
                if (showOnlySelectedServices && !form.serviceIds.includes(sv.id)) return false;
                const g = sv.gender ?? 'unisex';
                if (serviceGenderFilter !== 'all' && g !== serviceGenderFilter) return false;
                if (!q) return true;
                const haystack = `${sv.name} ${sv.description ?? ''}`.toLowerCase();
                return haystack.includes(q);
              });

              const otherSpecialists = specialists.filter((s) => s.id !== editing?.id);

              return (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">{localize('სერვისები')}</p>
                    {form.serviceIds.length > 0 && (
                      <span className="text-[11px] text-gray-500">
                        არჩეული: {form.serviceIds.length}
                      </span>
                    )}
                  </div>

                  {otherSpecialists.length > 0 && (
                    <div className="mb-2 p-2.5 rounded-lg bg-cream-50 border border-cream-200">
                      <p className="text-[11px] text-gray-500 mb-1.5">სხვისგან გადმოტანა:</p>
                      <div className="flex items-center gap-1.5">
                        <select
                          value=""
                          onChange={(e) => {
                            const v = e.target.value;
                            if (!v) return;
                            const [idStr, mode] = v.split(':');
                            void copyServicesFrom(Number(idStr), mode as 'replace' | 'append');
                            e.target.value = '';
                          }}
                          className="flex-1 px-2 py-1.5 text-xs rounded-md border border-cream-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300"
                        >
                          <option value="">{localize('აირჩიე სპეციალისტი…')}</option>
                          {form.serviceIds.length > 0 ? (
                            <>
                              <optgroup label="ჩანაცვლება">
                                {otherSpecialists.map((s) => (
                                  <option key={`r-${s.id}`} value={`${s.id}:replace`}>
                                    {s.name} — ჩანაცვლება
                                  </option>
                                ))}
                              </optgroup>
                              <optgroup label="დამატება">
                                {otherSpecialists.map((s) => (
                                  <option key={`a-${s.id}`} value={`${s.id}:append`}>
                                    {s.name} — დამატება
                                  </option>
                                ))}
                              </optgroup>
                            </>
                          ) : (
                            otherSpecialists.map((s) => (
                              <option key={s.id} value={`${s.id}:replace`}>
                                {s.name}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 mb-2">
                    <div className="relative">
                      <Search
                        size={14}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={serviceSearch}
                        onChange={(e) => setServiceSearch(e.target.value)}
                        placeholder={localize('სერვისის ძებნა')}
                        className="w-full pl-8 pr-8 py-1.5 text-sm rounded-lg border border-cream-200 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300"
                      />
                      {serviceSearch && (
                        <button
                          type="button"
                          onClick={() => setServiceSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-100"
                          aria-label="გასუფთავება"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { v: 'all', label: 'ყველა' },
                          { v: 'unisex', label: 'უნისექს' },
                          { v: 'female', label: 'ქალი' },
                          { v: 'male', label: 'კაცი' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => setServiceGenderFilter(opt.v)}
                          className={cn(
                            'text-[11px] px-2 py-1 rounded transition-colors',
                            serviceGenderFilter === opt.v
                              ? 'bg-primary-500 text-white'
                              : 'bg-cream-100 text-gray-600 hover:bg-cream-200',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                      <span className="mx-1 text-gray-300">|</span>
                      <button
                        type="button"
                        onClick={() => setShowOnlySelectedServices((v) => !v)}
                        disabled={form.serviceIds.length === 0}
                        className={cn(
                          'text-[11px] px-2 py-1 rounded transition-colors',
                          showOnlySelectedServices
                            ? 'bg-primary-500 text-white'
                            : 'bg-cream-100 text-gray-600 hover:bg-cream-200 disabled:text-gray-300 disabled:cursor-not-allowed disabled:hover:bg-cream-100',
                        )}
                      >
                        მონიშნული ({form.serviceIds.length})
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {filteredServices.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-3">
                        {localize('სერვისი ვერ მოიძებნა')}
                      </p>
                    ) : (
                      filteredServices.map((sv) => (
                        <label
                          key={sv.id}
                          className={cn(
                            'relative flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors',
                            form.serviceIds.includes(sv.id)
                              ? 'border-primary-400 bg-primary-50'
                              : 'border-cream-200 hover:border-primary-200',
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={form.serviceIds.includes(sv.id)}
                            onChange={() => toggleService(sv.id)}
                            className="sr-only"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-800 truncate">{sv.name}</p>
                            {sv.description && (
                              <p className="text-xs text-gray-500 truncate">{sv.description}</p>
                            )}
                          </div>
                          <span className="text-xs text-gray-500 shrink-0 whitespace-nowrap">
                            {sv.duration}წთ • {sv.price} {ka.common.gel}
                          </span>
                          {form.serviceIds.includes(sv.id) && (
                            <span className="text-primary-500 text-xs font-medium shrink-0">
                              &#10003;
                            </span>
                          )}
                        </label>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}

          {editing && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-700">აქტიური</span>
            </label>
          )}

          <div className="flex gap-2 pt-2">
            {editing && (
              <Button variant="danger" type="button" onClick={() => setDeleteTarget(editing)}>
                <Trash2 size={14} />
              </Button>
            )}
            <Button
              variant="outline"
              type="button"
              onClick={() => setShowModal(false)}
              className="flex-1"
            >
              {ka.common.cancel}
            </Button>
            <Button type="submit" isLoading={submitting} className="flex-1">
              {ka.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`წაიშალოს "${deleteTarget?.name}"?`}
        description={ka.confirmDialog.deleteWarning}
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
}
