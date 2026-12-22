import { ArrowLeft, Calendar, CalendarPlus, Pencil, Phone, Trash2, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { PatientIdentityForm } from '~/components/ehr/PatientIdentityForm';
import { useTenant } from '~/components/tenant/TenantProvider';
import { StatusBadge } from '~/components/ui/Badge';
import { Button } from '~/components/ui/Button';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { Input } from '~/components/ui/Input';
import { Modal } from '~/components/ui/Modal';
import { Textarea } from '~/components/ui/Textarea';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { MODULES } from '~/lib/tenant';
import { formatDateTimeGe } from '~/lib/utils/date';
import { formatPhoneDisplay } from '~/lib/utils/phone';

interface ClientFull {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  appointments: {
    id: number;
    startTime: string;
    endTime: string;
    status: string;
    service: { name: string; price: number } | null;
  }[];
}

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const fromHref = `${location.pathname}${location.search}`;
  const [client, setClient] = useState<ClientFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const { isSuperAdmin } = useAuth();
  const { hasModule } = useTenant();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadClient = useCallback(() => {
    if (!id) return;
    api.clients
      .getById(id)
      .then((data) => setClient(data as ClientFull))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  const openEdit = () => {
    if (!client) return;
    setForm({
      firstName: client.firstName,
      lastName: client.lastName || '',
      phone: client.phone,
      notes: client.notes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);

    try {
      await api.clients.update(id, form);
      toast.success(ka.common.success);
      setShowModal(false);
      loadClient();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await api.clients.delete(id);
      toast.success(ka.client.deleted);
      navigate('/clients', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  if (!client) {
    return <div className="p-8 text-center text-gray-400">{ka.client.notFound}</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-cream-200"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{ka.client.title}</h1>
      </div>

      {/* Client Info */}
      <div className="bg-white rounded-xl border border-cream-200 p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center">
            <User size={24} className="text-primary-600" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900">
              {client.firstName} {client.lastName}
            </h2>
            <p className="text-sm text-gray-500 flex items-center gap-1">
              <Phone size={14} />
              {formatPhoneDisplay(client.phone)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate(`/appointments/new?clientId=${id}`)}
              className="p-2 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-primary-600"
              title={ka.client.newAppointment}
            >
              <CalendarPlus size={18} />
            </button>
            <button
              type="button"
              onClick={openEdit}
              className="p-2 rounded-lg hover:bg-cream-100 text-gray-400 hover:text-gray-600"
            >
              <Pencil size={18} />
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={client.appointments.length > 0}
                className="p-2 rounded-lg hover:bg-cream-100 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-400"
                title={client.appointments.length > 0 ? ka.client.deleteBlocked : ka.client.delete}
                aria-label={ka.client.delete}
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
        {client.notes && (
          <p className="mt-4 text-sm text-gray-600 p-3 bg-cream-50 rounded-lg">{client.notes}</p>
        )}
      </div>

      {hasModule(MODULES.medicalRecord) && (
        <div className="bg-white rounded-xl border border-cream-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">{ka.ehr.patient}</h3>
          <PatientIdentityForm clientId={client.id} />
        </div>
      )}

      {/* Appointment History */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Calendar size={18} />
          {ka.client.history}
        </h3>

        <div className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
          {client.appointments.length === 0 ? (
            <div className="p-6 text-center text-gray-400">{ka.common.noData}</div>
          ) : (
            client.appointments.map((apt) => (
              <Link
                key={apt.id}
                to={`/appointments/${apt.id}`}
                state={{ from: fromHref }}
                className="flex items-center justify-between p-4 hover:bg-cream-50 transition-colors"
              >
                <div>
                  <p className="font-medium text-gray-900">{apt.service?.name}</p>
                  <p className="text-sm text-gray-500">{formatDateTimeGe(apt.startTime)}</p>
                </div>
                <StatusBadge status={apt.status} />
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={`${ka.common.edit}: ${client.firstName} ${client.lastName}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={ka.client.firstName}
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              required
            />
            <Input
              label={ka.client.lastName}
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
          </div>
          <Input
            label={ka.client.phone}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <Textarea
            label={ka.client.notes}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
          <div className="flex gap-2 pt-2">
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
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title={`${ka.client.deleteConfirm} ${`${client.firstName} ${client.lastName || ''}`.trim()}?`}
        description={ka.confirmDialog.deleteWarning}
        variant="danger"
        isLoading={deleting}
      />
    </div>
  );
}
