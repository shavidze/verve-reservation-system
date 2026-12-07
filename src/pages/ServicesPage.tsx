import { Clock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '~/components/auth/AuthProvider';
import { Button } from '~/components/ui/Button';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { Input } from '~/components/ui/Input';
import { Modal } from '~/components/ui/Modal';
import { SegmentedControl } from '~/components/ui/SegmentedControl';
import { Textarea } from '~/components/ui/Textarea';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { localize } from '~/lib/terminology';
import type { Gender, Service, Specialist } from '~/lib/types';
import { cn } from '~/lib/utils';

type GenderFilter = 'all' | Gender;

const GENDER_FILTER_KEY = 'services.genderFilter';

function readGenderFilter(): GenderFilter {
  try {
    const v = localStorage.getItem(GENDER_FILTER_KEY);
    if (v === 'all' || v === 'unisex' || v === 'female' || v === 'male') return v;
  } catch {
    // localStorage may be unavailable in private mode
  }
  return 'all';
}

function writeGenderFilter(v: GenderFilter) {
  try {
    localStorage.setItem(GENDER_FILTER_KEY, v);
  } catch {
    // ignore quota errors
  }
}

function GenderBadge({ gender }: { gender: Gender }) {
  if (gender === 'unisex') return null;
  const isFemale = gender === 'female';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border',
        isFemale
          ? 'bg-rose-50 text-rose-800 border-rose-200'
          : 'bg-sky-50 text-sky-800 border-sky-200',
      )}
    >
      {isFemale ? ka.service.genderFemale : ka.service.genderMale}
    </span>
  );
}

export function ServicesPage() {
  const { isSuperAdmin } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState({
    name: '',
    duration: '',
    price: '',
    description: '',
    gender: 'unisex' as Gender,
    specialistIds: [] as number[],
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [query, setQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>(() => readGenderFilter());

  const loadServices = () => {
    api.services
      .list()
      .then((data) => setServices(data as Service[]))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadServices();
    api.specialists
      .list()
      .then((data) => setSpecialists(data as Specialist[]))
      .catch((err) => console.error(err));
  }, []);

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      duration: '',
      price: '',
      description: '',
      gender: 'unisex',
      specialistIds: [],
    });
    setShowModal(true);
  };

  const openEdit = (svc: Service) => {
    setEditing(svc);
    setForm({
      name: svc.name,
      duration: String(svc.duration),
      price: String(svc.price),
      description: svc.description || '',
      gender: svc.gender ?? 'unisex',
      specialistIds: svc.specialistIds || [],
    });
    setShowModal(true);
  };

  const toggleSpecialist = (id: number) => {
    setForm((prev) => ({
      ...prev,
      specialistIds: prev.specialistIds.includes(id)
        ? prev.specialistIds.filter((sid) => sid !== id)
        : [...prev.specialistIds, id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (form.specialistIds.length === 0) {
      toast.error(localize('სპეციალისტი სავალდებულოა'));
      return;
    }

    setSubmitting(true);

    try {
      if (editing) {
        await api.services.update(editing.id, {
          name: form.name,
          duration: Number(form.duration),
          price: Number(form.price),
          description: form.description,
          gender: form.gender,
          specialistIds: form.specialistIds,
        });
      } else {
        await api.services.create({
          name: form.name,
          duration: Number(form.duration),
          price: Number(form.price),
          description: form.description,
          gender: form.gender,
          specialistIds: form.specialistIds,
        });
      }

      toast.success(editing ? localize('სერვისი განახლდა') : localize('სერვისი შეიქმნა'));
      setShowModal(false);
      loadServices();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (svc: Service) => {
    try {
      await api.services.update(svc.id, { isActive: !svc.isActive });
      loadServices();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.services.delete(deleteTarget.id);
      toast.success(localize('სერვისი წაიშალა'));
      setDeleteTarget(null);
      setShowModal(false);
      loadServices();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setDeleting(false);
    }
  };

  const getSpecialistById = (id: number) => specialists.find((s) => s.id === id);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredServices = services.filter((svc) => {
    const svcGender = svc.gender ?? 'unisex';
    if (genderFilter !== 'all' && svcGender !== genderFilter) return false;
    if (normalizedQuery) {
      const haystack = `${svc.name} ${svc.description ?? ''}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const handleGenderFilterChange = (v: GenderFilter) => {
    setGenderFilter(v);
    writeGenderFilter(v);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-gray-900">{ka.service.list}</h1>
        <div className="flex items-center gap-2 ml-auto">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={localize('სერვისის ძებნა')}
              className="w-56 pl-9 pr-8 py-2 rounded-lg border border-cream-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-300"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-cream-100"
                aria-label="გასუფთავება"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {isSuperAdmin && (
            <Button onClick={openNew}>
              <Plus size={16} />
              {ka.common.add}
            </Button>
          )}
        </div>
      </div>

      <div className="flex justify-start">
        <SegmentedControl
          name="services-gender-filter"
          ariaLabel={ka.service.genderFilter}
          size="sm"
          value={genderFilter}
          onChange={handleGenderFilterChange}
          options={[
            { value: 'all', label: ka.service.genderAll },
            { value: 'unisex', label: ka.service.genderUnisex },
            { value: 'female', label: ka.service.genderFemale },
            { value: 'male', label: ka.service.genderMale },
          ]}
        />
      </div>

      {!loading && filteredServices.length === 0 && (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {query ? localize('სერვისი ვერ მოიძებნა') : ka.common.noData}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }, (_, i) => (
              <div key={`skeleton-${i}`} className="h-32 bg-cream-100 rounded-xl animate-pulse" />
            ))
          : filteredServices.map((svc) => (
              <div
                key={svc.id}
                className={cn(
                  'bg-white rounded-xl border border-cream-200 p-4 space-y-3',
                  !svc.isActive && 'opacity-60',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{svc.name}</h3>
                    <GenderBadge gender={svc.gender ?? 'unisex'} />
                  </div>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => openEdit(svc)}
                      className="p-1.5 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-gray-600 shrink-0"
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                </div>
                {svc.description && <p className="text-sm text-gray-500">{svc.description}</p>}

                {/* Specialist badges */}
                {svc.specialistIds && svc.specialistIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {svc.specialistIds.map((sid) => {
                      const sp = getSpecialistById(sid);
                      if (!sp) return null;
                      return (
                        <span
                          key={sid}
                          className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-cream-100 text-gray-700"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: sp.color }}
                          />
                          {sp.name}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1 text-gray-500">
                    <Clock size={14} />
                    {svc.duration} {ka.service.minutes}
                  </span>
                  <span className="font-semibold text-primary-600">
                    {svc.price} {ka.common.gel}
                  </span>
                </div>
                {isSuperAdmin ? (
                  <button
                    type="button"
                    onClick={() => toggleActive(svc)}
                    className={cn(
                      'text-xs px-2 py-1 rounded-full',
                      svc.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500',
                    )}
                  >
                    {svc.isActive ? ka.service.active : ka.service.inactive}
                  </button>
                ) : (
                  <span
                    className={cn(
                      'text-xs px-2 py-1 rounded-full',
                      svc.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500',
                    )}
                  >
                    {svc.isActive ? ka.service.active : ka.service.inactive}
                  </span>
                )}
              </div>
            ))}
      </div>

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={
          editing ? `${ka.common.edit}: ${editing.name}` : `${ka.common.add} ${ka.service.title}`
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={ka.service.name}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={`${ka.service.duration} (${ka.service.minutes})`}
              type="number"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              required
            />
            <Input
              label={`${ka.service.price} (${ka.common.gel})`}
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
          </div>
          <Textarea
            label={ka.service.description}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">{ka.service.gender}</p>
            <SegmentedControl
              name="service-gender"
              ariaLabel={ka.service.gender}
              size="md"
              fullWidth
              value={form.gender}
              onChange={(v) => setForm({ ...form, gender: v })}
              options={[
                { value: 'unisex', label: ka.service.genderUnisex },
                { value: 'female', label: ka.service.genderFemale },
                { value: 'male', label: ka.service.genderMale },
              ]}
            />
          </div>

          {/* Specialist checkboxes */}
          {specialists.length > 0 && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">
                {ka.specialist.title}
                <span className="text-red-500"> *</span>
              </p>
              <div className="space-y-2">
                {specialists.map((sp) => (
                  <label
                    key={sp.id}
                    className={cn(
                      'relative flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors',
                      form.specialistIds.includes(sp.id)
                        ? 'border-primary-400 bg-primary-50'
                        : 'border-cream-200 hover:border-primary-200',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={form.specialistIds.includes(sp.id)}
                      onChange={() => toggleSpecialist(sp.id)}
                      className="sr-only"
                    />
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: sp.color }}
                    />
                    <span className="text-sm text-gray-800">{sp.name}</span>
                    {form.specialistIds.includes(sp.id) && (
                      <span className="ml-auto text-primary-500 text-xs font-medium">&#10003;</span>
                    )}
                  </label>
                ))}
              </div>
              {form.specialistIds.length === 0 && (
                <p className="text-xs text-red-500 mt-1.5">
                  {localize('სპეციალისტი სავალდებულოა')}
                </p>
              )}
            </div>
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
            <Button
              type="submit"
              isLoading={submitting}
              disabled={form.specialistIds.length === 0}
              className="flex-1"
            >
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
