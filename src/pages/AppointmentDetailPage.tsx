import {
  ArrowLeft,
  Banknote,
  Calendar,
  Clock,
  CreditCard,
  History,
  Pencil,
  Phone,
  Search,
  Syringe,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { BookingTimeline } from '~/components/calendar/BookingTimeline';
import { WeekStrip } from '~/components/calendar/WeekStrip';
import { StatusBadge } from '~/components/ui/Badge';
import { Button } from '~/components/ui/Button';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import type { DiscountPickerValue } from '~/components/ui/DiscountPicker';
import { DiscountPicker } from '~/components/ui/DiscountPicker';
import { Modal } from '~/components/ui/Modal';
import { TimeInput } from '~/components/ui/TimeInput';
import type { BusySlot } from '~/components/ui/TimePicker';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { useSettings } from '~/lib/hooks/useSettings';
import { localize } from '~/lib/terminology';
import type {
  AppointmentHistoryGroup,
  AppointmentProductItem,
  AppointmentServiceItem,
  Specialist,
} from '~/lib/types';
import { cn } from '~/lib/utils';
import {
  formatDateGe,
  formatDateTimeGe,
  formatTimeGe,
  parseAsUtc,
  tbilisiInputFromServer,
  tbilisiInputToUtcIso,
} from '~/lib/utils/date';
import { formatPhoneDisplay } from '~/lib/utils/phone';

interface AppointmentFull {
  id: number;
  clientId: number;
  serviceId: number;
  specialistId: number | null;
  startTime: string;
  endTime: string;
  isEndTimeAuto: boolean;
  status: string;
  notes: string | null;
  paymentMethod: string | null;
  paymentAmount: number | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  client: { id: number; firstName: string; lastName: string; phone: string };
  service: {
    id: number;
    name: string;
    duration: number;
    price: number;
    description?: string | null;
  };
  specialist: { id: number; name: string; color: string } | null;
  services: AppointmentServiceItem[];
  discount: {
    amount: number;
    code: string | null;
    source: 'Code' | 'Manual' | null;
    type: 'Percentage' | 'Fixed' | null;
    value: number | null;
    reason: string | null;
  } | null;
  reminders: {
    id: number;
    type: string;
    scheduledAt: string;
    status: string;
    sentAt: string | null;
    errorMessage?: string | null;
  }[];
}

interface ServiceOption {
  id: number;
  name: string;
  duration: number;
  price: number;
  description?: string | null;
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes);
  const newH = Math.floor(total / 60);
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

export function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin } = useAuth();

  // Smart back navigation. Three layers, in order:
  //   1. `location.state.from` — explicit referrer (pathname + search) passed
  //      by the caller. Most reliable: preserves the exact URL the user came
  //      from, so any filters in the query string survive.
  //   2. `navigate(-1)` — browser back. Works when history exists but loses
  //      the URL state if the caller didn't pass `from` and the previous URL
  //      was REPLACED (e.g. our filter-sync useEffect uses replace).
  //   3. `/appointments` — fallback for hard refresh / direct URL entry where
  //      no history nor referrer is available.
  type FromState = { from?: string };
  const fromHref = (location.state as FromState | null)?.from;
  const goBack = () => {
    if (fromHref) {
      navigate(fromHref);
    } else if (location.key !== 'default') {
      navigate(-1);
    } else {
      navigate('/appointments');
    }
  };
  const settings = useSettings();
  const [appointment, setAppointment] = useState<AppointmentFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState<'CANCELLED' | 'NO_SHOW' | 'DELETE' | null>(
    null,
  );
  const [actionLoading, setActionLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentDiscount, setPaymentDiscount] = useState<DiscountPickerValue>({ mode: 'none' });
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('');
  const [editSpecialistId, setEditSpecialistId] = useState<number | null>(null);
  const [editServiceIds, setEditServiceIds] = useState<number[]>([]);
  const [editLoading, setEditLoading] = useState(false);
  const [editEndTouched, setEditEndTouched] = useState(false);
  const [editServiceSearch, setEditServiceSearch] = useState('');
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);

  // Data for edit modal
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [availableServices, setAvailableServices] = useState<ServiceOption[]>([]);

  // History
  const [historyGroups, setHistoryGroups] = useState<AppointmentHistoryGroup[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchAppointment = useCallback(async () => {
    if (!id) return;
    try {
      const data = await api.appointments.getById(id);
      setAppointment(data as AppointmentFull);
    } catch (err) {
      console.error('appointment fetch failed', err);
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    fetchAppointment().finally(() => setLoading(false));
  }, [id, fetchAppointment]);

  const loadHistory = useCallback(async () => {
    if (!id) return;
    setHistoryLoading(true);
    try {
      const groups = await api.appointments.getHistory(id);
      setHistoryGroups(groups);
    } catch (err) {
      console.error('history fetch failed', err);
    } finally {
      setHistoryLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const updateStatus = async (status: string) => {
    if (!id) return;
    setActionLoading(true);
    try {
      const updated = await api.appointments.update(id, { status });
      setAppointment((prev) => (prev ? { ...prev, ...updated } : prev) as AppointmentFull | null);
      toast.success(ka.common.success);
      setConfirmAction(null);
      loadHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setActionLoading(false);
    }
  };

  const markPayment = async (method: 'Cash' | 'Card') => {
    if (!id) return;
    setPaymentLoading(true);
    try {
      await api.payments.markPaid(Number(id), method);
      const updated = await api.appointments.getById(id);
      setAppointment(updated as AppointmentFull);
      toast.success('გადახდა მონიშნულია');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setPaymentLoading(false);
    }
  };

  const openPaymentModal = () => {
    if (!appointment) return;
    // Pre-fill from existing discount if any
    if (appointment.discount) {
      if (appointment.discount.source === 'Manual') {
        setPaymentDiscount({
          mode: 'manual',
          manual: {
            type: (appointment.discount.type ?? 'Percentage') as 'Percentage' | 'Fixed',
            value: appointment.discount.value ?? 0,
            reason: appointment.discount.reason,
          },
        });
      } else if (appointment.discount.code) {
        const total = appointment.services?.length
          ? appointment.services.reduce((s, x) => s + x.price, 0)
          : appointment.service.price;
        setPaymentDiscount({
          mode: 'code',
          code: appointment.discount.code,
          codeResult: {
            code: appointment.discount.code,
            type: (appointment.discount.type ?? 'Percentage') as 'Percentage' | 'Fixed',
            value: appointment.discount.value ?? 0,
            discountAmount: appointment.discount.amount,
            finalPrice: Math.max(0, total - appointment.discount.amount),
          },
        });
      }
    } else {
      setPaymentDiscount({ mode: 'none' });
    }
    setPaymentMethod(null);
    setPaymentAmount('');
    setShowPaymentModal(true);
  };

  const submitPaymentModal = async () => {
    if (!id || !appointment || !paymentMethod) return;
    setPaymentLoading(true);
    try {
      // Step 1: Sync discount if changed
      const hadDiscount = !!appointment.discount;
      const wantsNone = paymentDiscount.mode === 'none';
      const wantsManual =
        paymentDiscount.mode === 'manual' &&
        paymentDiscount.manual &&
        paymentDiscount.manual.value > 0;
      const wantsCode = paymentDiscount.mode === 'code' && paymentDiscount.codeResult;

      if (hadDiscount && wantsNone) {
        await api.discounts.remove(id);
      } else if (wantsManual && paymentDiscount.manual) {
        await api.discounts.applyManual(id, paymentDiscount.manual);
      } else if (wantsCode && paymentDiscount.codeResult) {
        // Re-apply via update if code changed; otherwise it's already applied
        if (!hadDiscount || appointment.discount?.code !== paymentDiscount.codeResult.code) {
          await api.appointments.update(id, { discountCode: paymentDiscount.codeResult.code });
        }
      }

      // Step 2: Mark paid (backend re-computes amount with current discount)
      const amount = paymentAmount.trim() === '' ? undefined : Number(paymentAmount);
      await api.payments.markPaid(Number(id), paymentMethod, amount);

      const updated = await api.appointments.getById(id);
      setAppointment(updated as AppointmentFull);
      setShowPaymentModal(false);
      toast.success('გადახდა მონიშნულია');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setPaymentLoading(false);
    }
  };

  const openEditModal = async () => {
    if (!appointment) return;
    const { date, time } = tbilisiInputFromServer(appointment.startTime);
    setEditDate(date);
    setEditTime(time);
    setEditEndTime(tbilisiInputFromServer(appointment.endTime).time);
    setEditPaymentMethod(appointment.paymentMethod || '');
    setEditSpecialistId(appointment.specialistId);
    setEditServiceIds(
      appointment.services?.length > 0
        ? appointment.services.map((s) => s.serviceId)
        : [appointment.serviceId],
    );
    // Initialize manual-edit flag from server: auto → touched=false; manual → touched=true.
    setEditEndTouched(!(appointment.isEndTimeAuto ?? true));
    setEditServiceSearch('');

    // Load specialists and services
    try {
      const [specs, svcs] = await Promise.all([api.specialists.list(), api.services.list()]);
      setSpecialists(specs as Specialist[]);
      setAvailableServices(
        (svcs as ServiceOption[]).filter((s) =>
          'isActive' in s ? (s as { isActive: boolean }).isActive : true,
        ),
      );
    } catch {
      // use empty lists
    }

    setShowEditModal(true);
  };

  // Fetch busy slots for selected date/specialist, excluding this appointment
  useEffect(() => {
    if (!showEditModal || !editDate) return;
    let cancelled = false;
    api.appointments
      .list({
        date: editDate,
        specialistId: editSpecialistId ? String(editSpecialistId) : undefined,
      })
      .then((items) => {
        if (cancelled) return;
        const slots: BusySlot[] = (
          items as Array<{
            id: number;
            status: string;
            startTime: string;
            endTime: string;
            service?: { name?: string };
            specialist?: { color?: string } | null;
            client?: { firstName?: string; lastName?: string } | null;
          }>
        )
          .filter(
            (a) => (a.status === 'SCHEDULED' || a.status === 'COMPLETED') && a.id !== Number(id),
          )
          .map((a) => {
            const fn = a.client?.firstName?.trim() ?? '';
            const ln = a.client?.lastName?.trim() ?? '';
            const clientName = [fn, ln].filter(Boolean).join(' ') || undefined;
            return {
              start: formatTimeGe(a.startTime),
              end: formatTimeGe(a.endTime),
              label: a.service?.name ?? '',
              color: a.specialist?.color ?? undefined,
              clientName,
            };
          });
        setBusySlots(slots);
      })
      .catch((err) => console.error('busy fetch', err));
    return () => {
      cancelled = true;
    };
  }, [showEditModal, editDate, editSpecialistId, id]);

  const editTotalDuration = editServiceIds.reduce((sum, sid) => {
    const svc = availableServices.find((s) => s.id === sid);
    return sum + (svc?.duration ?? 0);
  }, 0);

  const editConflictBusy = (() => {
    if (!editTime || !editEndTime) return null;
    const [sh, sm] = editTime.split(':').map(Number);
    const [eh, em] = editEndTime.split(':').map(Number);
    const sM = sh * 60 + sm;
    const eM = eh * 60 + em;
    if (eM <= sM) return null;
    for (const b of busySlots) {
      const [bsh, bsm] = b.start.split(':').map(Number);
      const [beh, bem] = b.end.split(':').map(Number);
      const bs = bsh * 60 + bsm;
      const be = beh * 60 + bem;
      if (sM < be && eM > bs) return b;
    }
    return null;
  })();

  // Filter services by selected specialist
  const specialistFilteredServices =
    editSpecialistId && specialists.length > 0
      ? availableServices.filter((svc) => {
          const fullSvc = availableServices.find((s) => s.id === svc.id);
          if (!fullSvc) return false;
          // Check if specialist has this service via specialistIds on the service
          const raw = fullSvc as unknown as { specialistIds?: number[] };
          return (
            !raw.specialistIds ||
            raw.specialistIds.length === 0 ||
            raw.specialistIds.includes(editSpecialistId)
          );
        })
      : availableServices;

  // Additionally filter by free-text search (name + description). Selected services
  // always remain visible so users don't accidentally lose their selection.
  const filteredServices = (() => {
    const q = editServiceSearch.trim().toLowerCase();
    if (!q) return specialistFilteredServices;
    return specialistFilteredServices.filter(
      (svc) =>
        editServiceIds.includes(svc.id) ||
        svc.name.toLowerCase().includes(q) ||
        (svc.description?.toLowerCase().includes(q) ?? false),
    );
  })();

  const toggleService = (serviceId: number) => {
    setEditServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId],
    );
  };

  const handleEditSave = async () => {
    if (!id || !editDate || !editTime) return;
    if (editServiceIds.length === 0) {
      toast.error(localize('აირჩიეთ მინიმუმ ერთი სერვისი'));
      return;
    }
    setEditLoading(true);
    try {
      const updateData: {
        startTime: string;
        endTime?: string;
        isEndTimeAuto?: boolean;
        paymentMethod?: string;
        specialistId?: number;
        services?: { serviceId: number }[];
      } = {
        startTime: tbilisiInputToUtcIso(editDate, editTime),
      };
      if (editEndTouched) {
        if (editEndTime) {
          updateData.endTime = tbilisiInputToUtcIso(editDate, editEndTime);
        }
      } else {
        // No manual override — let server recompute from Σduration of the (possibly new) services.
        updateData.isEndTimeAuto = true;
      }
      if (editPaymentMethod) {
        updateData.paymentMethod = editPaymentMethod;
      }
      if (editSpecialistId) {
        updateData.specialistId = editSpecialistId;
      }
      updateData.services = editServiceIds.map((sid) => ({ serviceId: sid }));

      const updated = await api.appointments.update(id, updateData);
      setAppointment((prev) => (prev ? { ...prev, ...updated } : prev) as AppointmentFull | null);
      toast.success(ka.common.success);
      setShowEditModal(false);
      loadHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await api.appointments.delete(id);
      toast.success('ჯავშანი წაიშალა');
      navigate('/appointments');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-400">{ka.common.loading}</div>;
  }

  if (!appointment) {
    return <div className="p-8 text-center text-gray-400">ჯავშანი ვერ მოიძებნა</div>;
  }

  const totalPrice =
    appointment.services && appointment.services.length > 0
      ? appointment.services.reduce((sum, s) => sum + s.price, 0)
      : appointment.service.price;

  const totalDuration =
    appointment.services && appointment.services.length > 0
      ? appointment.services.reduce((sum, s) => sum + s.duration, 0)
      : appointment.service.duration;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={goBack} className="p-2 rounded-lg hover:bg-cream-200">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{ka.appointment.details}</h1>
        </div>
        {(appointment.status === 'SCHEDULED' ||
          (appointment.status === 'COMPLETED' && isSuperAdmin)) && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openEditModal}
              className="p-2 rounded-lg hover:bg-cream-200 text-gray-400 hover:text-gray-600"
              title={ka.common.edit}
            >
              <Pencil size={18} />
            </button>
            {isSuperAdmin && appointment.status === 'SCHEDULED' && (
              <button
                type="button"
                onClick={() => setConfirmAction('DELETE')}
                className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
                title={ka.common.delete}
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-cream-200 p-6 space-y-6">
        {/* Status + Payment */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusBadge status={appointment.status} />
            {appointment.paymentMethod && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
                {appointment.paymentMethod === 'CASH' || appointment.paymentMethod === 'Cash'
                  ? ka.payment.cash
                  : ka.payment.card}
              </span>
            )}
          </div>
          <span className="text-sm text-gray-400">{formatDateTimeGe(appointment.createdAt)}</span>
        </div>

        {/* Specialist */}
        {appointment.specialist && (
          <div className="flex items-center gap-3 p-3 bg-cream-50 rounded-lg">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: appointment.specialist.color }}
            >
              {appointment.specialist.name.charAt(0)}
            </div>
            <div>
              <p className="text-xs text-gray-400">{ka.specialist.title}</p>
              <p className="font-medium text-gray-900">{appointment.specialist.name}</p>
            </div>
          </div>
        )}

        {/* Client */}
        <div className="space-y-2">
          <Link
            to={`/clients/${appointment.clientId}`}
            className="flex items-center gap-3 p-3 bg-cream-50 rounded-lg hover:bg-cream-100 transition-colors"
          >
            <User size={18} className="text-primary-500" />
            <div>
              <p className="font-medium text-gray-900">
                {appointment.client.firstName} {appointment.client.lastName}
              </p>
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <Phone size={14} />
                {formatPhoneDisplay(appointment.client.phone)}
              </p>
            </div>
          </Link>
        </div>

        {/* Services (multi) */}
        {appointment.services && appointment.services.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-400">{ka.booking.step3}</p>
            {appointment.services.map((svc) => (
              <div key={svc.id} className="p-3 bg-cream-50 rounded-lg">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-gray-900 flex items-center gap-1.5">
                    <Syringe size={14} className="text-primary-500 shrink-0" />
                    {svc.serviceName}
                  </p>
                  <span className="text-sm font-medium text-primary-600 shrink-0">
                    {svc.price} {ka.common.gel}
                  </span>
                </div>
                {svc.serviceDescription && (
                  <p className="text-sm text-gray-600 ml-5 mt-0.5">{svc.serviceDescription}</p>
                )}
                <p className="text-sm text-gray-500 ml-5">
                  {svc.duration} {ka.service.minutes}
                </p>
                {svc.products && svc.products.length > 0 && (
                  <div className="mt-2 ml-5 space-y-1">
                    {svc.products.map((p: AppointmentProductItem) => (
                      <p key={p.id} className="text-xs text-gray-400">
                        {p.productName}: {p.quantity} {p.unit}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between text-sm pt-1">
              <span className="text-gray-500">
                {ka.report.total}: {totalDuration} {ka.service.minutes}
              </span>
              <span className="font-bold text-primary-700">
                {totalPrice} {ka.common.gel}
              </span>
            </div>
          </div>
        ) : (
          /* Fallback: single service */
          <div className="p-3 bg-cream-50 rounded-lg">
            <p className="text-xs text-gray-400 mb-1">{ka.service.title}</p>
            <p className="font-medium text-gray-900">{appointment.service.name}</p>
            {appointment.service.description && (
              <p className="text-sm text-gray-600 mt-0.5">{appointment.service.description}</p>
            )}
            <p className="text-sm text-gray-500 mt-0.5">
              {appointment.service.duration} {ka.service.minutes} &middot;{' '}
              {appointment.service.price} {ka.common.gel}
            </p>
          </div>
        )}

        {/* Date & Time */}
        <div className="p-3 bg-cream-50 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">თარიღი და დრო</p>
          <p className="font-medium text-gray-900 flex items-center gap-1">
            <Calendar size={14} />
            {formatDateTimeGe(appointment.startTime)}
          </p>
          <p className="text-sm text-gray-500 flex items-center gap-1">
            <Clock size={14} />
            {formatTimeGe(appointment.startTime)} - {formatTimeGe(appointment.endTime)}
          </p>
        </div>

        {/* Discount Info + Manage */}
        <DiscountSection appointment={appointment} onChanged={() => fetchAppointment()} />

        {/* Payment Info */}
        {appointment.paymentMethod && (
          <div className="p-3 bg-green-50 border border-green-100 rounded-lg">
            <p className="text-xs text-gray-400 mb-1">{ka.payment.title}</p>
            <div className="flex items-center justify-between">
              <p className="font-medium text-green-800 flex items-center gap-1.5">
                {appointment.paymentMethod === 'CASH' || appointment.paymentMethod === 'Cash' ? (
                  <Banknote size={16} />
                ) : (
                  <CreditCard size={16} />
                )}
                {appointment.paymentMethod === 'CASH' || appointment.paymentMethod === 'Cash'
                  ? ka.payment.cash
                  : ka.payment.card}
              </p>
              <span className="font-semibold text-green-700">
                {appointment.paymentAmount} {ka.common.gel}
              </span>
            </div>
            {appointment.paidAt && (
              <p className="text-xs text-green-600 mt-1">{formatDateTimeGe(appointment.paidAt)}</p>
            )}
            {appointment.status === 'COMPLETED' && isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  const otherMethod =
                    appointment.paymentMethod === 'CASH' || appointment.paymentMethod === 'Cash'
                      ? 'Card'
                      : 'Cash';
                  markPayment(otherMethod);
                }}
                disabled={paymentLoading}
                className="mt-2 text-xs text-primary-600 hover:text-primary-800 transition-colors"
              >
                {appointment.paymentMethod === 'CASH' || appointment.paymentMethod === 'Cash'
                  ? 'ბარათზე შეცვლა'
                  : 'ნაღდზე შეცვლა'}
              </button>
            )}
          </div>
        )}

        {/* Notes */}
        {appointment.notes && (
          <div className="p-3 bg-cream-50 rounded-lg">
            <p className="text-xs text-gray-400 mb-1">{ka.appointment.notes}</p>
            <p className="text-sm text-gray-700">{appointment.notes}</p>
          </div>
        )}

        {/* SMS Reminders */}
        {appointment.reminders && appointment.reminders.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">SMS შეხსენებები</p>
            <div className="space-y-2">
              {appointment.reminders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between text-sm p-2 bg-cream-50 rounded"
                >
                  <span className="text-gray-600">
                    {r.type === 'DAY_BEFORE' ? 'წინა დღე' : '2 საათი ადრე'}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-medium',
                      r.status === 'SENT'
                        ? 'text-green-600'
                        : r.status === 'FAILED'
                          ? 'text-red-600'
                          : r.status === 'CANCELLED'
                            ? 'text-gray-400'
                            : 'text-yellow-600',
                    )}
                  >
                    {ka.sms[r.status.toLowerCase() as keyof typeof ka.sms] || r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions — status changes */}
        {appointment.status === 'SCHEDULED' &&
          (() => {
            const startMs = parseAsUtc(appointment.startTime).getTime();
            const beforeStart = !isSuperAdmin && Date.now() < startMs;
            const beforeStartTitle = 'ღილაკი ჯავშნის დროის დადგომამდე ხელმისაწვდომი არ არის';
            return (
              <div className="flex gap-2 pt-4 border-t border-cream-200">
                <Button
                  variant="primary"
                  onClick={() => updateStatus('COMPLETED')}
                  className="flex-1"
                  disabled={beforeStart}
                  title={beforeStart ? beforeStartTitle : undefined}
                >
                  {ka.appointment.complete}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setConfirmAction('NO_SHOW')}
                  className="flex-1"
                  disabled={beforeStart}
                  title={beforeStart ? beforeStartTitle : undefined}
                >
                  {ka.appointment.noShow}
                </Button>
                <Button
                  variant="danger"
                  onClick={() => setConfirmAction('CANCELLED')}
                  className="flex-1"
                >
                  {ka.appointment.cancel}
                </Button>
              </div>
            );
          })()}

        {/* Mark as paid (only for completed + unpaid) */}
        {appointment.status === 'COMPLETED' && !appointment.paymentMethod && (
          <div className="pt-4 border-t border-cream-200">
            <Button onClick={openPaymentModal} isLoading={paymentLoading} className="w-full">
              <CreditCard size={16} />
              {ka.payment.markPaid}
            </Button>
          </div>
        )}
      </div>

      {/* Change History */}
      {!historyLoading && historyGroups.length > 0 && (
        <div className="bg-white rounded-xl border border-cream-200 p-6">
          <h3 className="text-sm font-medium text-gray-700 mb-4 flex items-center gap-2">
            <History size={16} className="text-primary-500" />
            {ka.history.title}
          </h3>
          <div className="space-y-4">
            {historyGroups.map((group) => (
              <div key={group.batchId} className="border-l-2 border-cream-200 pl-4">
                <p className="text-xs text-gray-400 mb-1">
                  <span className="font-medium text-gray-600">{group.changedByName}</span>
                  {' \u00B7 '}
                  {formatDateTimeGe(group.changedAt)}
                </p>
                <div className="space-y-1">
                  {group.changes.map((change, i) => (
                    <p key={i} className="text-sm text-gray-700">
                      <span className="text-gray-500">
                        {ka.history.fields[change.fieldName] || change.fieldName}:
                      </span>{' '}
                      <span className="text-red-400 line-through">
                        {change.oldValue || '\u2014'}
                      </span>
                      {' \u2192 '}
                      <span className="text-green-700 font-medium">
                        {change.newValue || '\u2014'}
                      </span>
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={confirmAction === 'CANCELLED'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => updateStatus('CANCELLED')}
        title={ka.confirmDialog.cancelAppointment}
        description={ka.confirmDialog.cancelAppointmentDesc}
        variant="danger"
        isLoading={actionLoading}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'NO_SHOW'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => updateStatus('NO_SHOW')}
        title={ka.confirmDialog.noShowAppointment}
        description={ka.confirmDialog.noShowAppointmentDesc}
        variant="warning"
        isLoading={actionLoading}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'DELETE'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleDelete}
        title="გსურთ ჯავშნის წაშლა?"
        description={ka.confirmDialog.deleteWarning}
        variant="danger"
        isLoading={actionLoading}
      />

      {/* Edit Modal */}
      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="რედაქტირება">
        <div className="space-y-4">
          {/* Specialist dropdown */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-1">{ka.specialist.title}</p>
            <select
              value={editSpecialistId ?? ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                setEditSpecialistId(val);
              }}
              className="w-full rounded-lg border border-cream-200 px-3 py-2 text-sm focus:border-primary-400 focus:ring-1 focus:ring-primary-400 outline-none"
            >
              <option value="">--</option>
              {specialists
                .filter((s) => s.isActive)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </div>

          {/* Services checkboxes */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">{ka.booking.selectServices}</p>
            <div className="relative mb-2">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />
              <input
                type="text"
                value={editServiceSearch}
                onChange={(e) => setEditServiceSearch(e.target.value)}
                placeholder="ძებნა სახელით ან აღწერით..."
                className="w-full rounded-lg border border-cream-200 pl-9 pr-9 py-2 text-sm focus:border-primary-400 focus:ring-1 focus:ring-primary-400 outline-none"
              />
              {editServiceSearch && (
                <button
                  type="button"
                  onClick={() => setEditServiceSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-cream-100"
                  aria-label="გასუფთავება"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {filteredServices.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">
                  {localize('სერვისი ვერ მოიძებნა')}
                </p>
              ) : null}
              {filteredServices.map((svc) => (
                <label
                  key={svc.id}
                  className={cn(
                    'flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors',
                    editServiceIds.includes(svc.id)
                      ? 'border-primary-400 bg-primary-50'
                      : 'border-cream-200 hover:bg-cream-50',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={editServiceIds.includes(svc.id)}
                    onChange={() => toggleService(svc.id)}
                    className="accent-primary-500"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{svc.name}</p>
                    {svc.description && (
                      <p className="text-xs text-gray-600 mt-0.5">{svc.description}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-0.5">
                      {svc.duration} {ka.service.minutes} &middot; {svc.price} {ka.common.gel}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Week strip + interactive timeline */}
          <WeekStrip selectedDate={editDate} onDateChange={setEditDate} />
          <BookingTimeline
            date={editDate}
            workStartHour={settings.workStartHour}
            workEndHour={settings.workEndHour}
            busy={busySlots}
            draftStart={editTime || null}
            draftEnd={editEndTime || null}
            totalDuration={editTotalDuration}
            specialistColor={specialists.find((s) => s.id === editSpecialistId)?.color}
            onDraftChange={(s, e) => {
              setEditTime(s);
              setEditEndTime(e);
              setEditEndTouched(true);
            }}
          />

          {/* Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-1">დაწყება</p>
              <TimeInput
                value={editTime}
                onChange={(v) => {
                  setEditTime(v);
                  if (!editEndTouched && v && editTotalDuration > 0) {
                    setEditEndTime(addMinutesToTime(v, editTotalDuration));
                  }
                }}
                minHour={settings.workStartHour}
                maxHour={settings.workEndHour}
                dateLabel={editDate ? formatDateGe(new Date(`${editDate}T00:00:00`)) : undefined}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium text-gray-700">დასრულება</p>
                {!editEndTouched ? (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-50 text-primary-700 font-medium">
                    {ka.booking.endTimeAuto}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditEndTouched(false);
                      if (editTime && editTotalDuration > 0) {
                        setEditEndTime(addMinutesToTime(editTime, editTotalDuration));
                      }
                    }}
                    className="text-[11px] text-primary-600 hover:text-primary-700 hover:underline"
                  >
                    {ka.booking.endTimeReset}
                  </button>
                )}
              </div>
              <TimeInput
                value={editEndTime}
                onChange={(v) => {
                  setEditEndTime(v);
                  setEditEndTouched(true);
                }}
                minHour={settings.workStartHour}
                maxHour={settings.workEndHour}
                dateLabel={editDate ? formatDateGe(new Date(`${editDate}T00:00:00`)) : undefined}
              />
            </div>
          </div>
          {editEndTouched &&
            editTime &&
            editEndTime &&
            (() => {
              const [sh, sm] = editTime.split(':').map(Number);
              const [eh, em] = editEndTime.split(':').map(Number);
              const actual = eh * 60 + em - (sh * 60 + sm);
              if (actual <= 0 || actual === editTotalDuration) return null;
              return (
                <p className="text-xs text-amber-700 -mt-2">
                  {ka.booking.endTimeMismatch
                    .replace('{actual}', String(actual))
                    .replace('{expected}', String(editTotalDuration))}
                </p>
              );
            })()}

          {/* Payment method dropdown — SUPERADMIN only */}
          {isSuperAdmin && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-1">{ka.payment.title}</p>
              <select
                value={editPaymentMethod}
                onChange={(e) => setEditPaymentMethod(e.target.value)}
                className="w-full rounded-lg border border-cream-200 px-3 py-2 text-sm focus:border-primary-400 focus:ring-1 focus:ring-primary-400 outline-none"
              >
                <option value="">--</option>
                <option value="Cash">{ka.payment.cash}</option>
                <option value="Card">{ka.payment.card}</option>
              </select>
            </div>
          )}

          {editConflictBusy && (
            <p className="text-xs text-red-600">
              კონფლიქტი: {editConflictBusy.start}—{editConflictBusy.end}
              {editConflictBusy.clientName ? ` (${editConflictBusy.clientName})` : ''}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowEditModal(false)} className="flex-1">
              {ka.common.cancel}
            </Button>
            <Button
              onClick={handleEditSave}
              isLoading={editLoading}
              disabled={!editDate || !editTime || editServiceIds.length === 0 || !!editConflictBusy}
              className="flex-1"
            >
              {ka.common.save}
            </Button>
          </div>
        </div>
      </Modal>

      {/* 1-step Payment Marking Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title={ka.payment.markPaid}
      >
        <div className="space-y-4">
          {(() => {
            const totalPrice = appointment.services?.length
              ? appointment.services.reduce((s, x) => s + x.price, 0)
              : appointment.service.price;
            const dp = paymentDiscount;
            let discAmount = 0;
            if (dp.mode === 'code' && dp.codeResult) {
              discAmount = dp.codeResult.discountAmount;
            } else if (dp.mode === 'manual' && dp.manual && dp.manual.value > 0) {
              discAmount =
                dp.manual.type === 'Percentage'
                  ? Math.round(((totalPrice * dp.manual.value) / 100) * 100) / 100
                  : Math.min(dp.manual.value, totalPrice);
            }
            const finalPrice = Math.max(0, totalPrice - discAmount);

            return (
              <>
                <DiscountPicker
                  totalPrice={totalPrice}
                  value={paymentDiscount}
                  onChange={setPaymentDiscount}
                />

                {/* Total summary */}
                <div className="flex items-center justify-between p-3 bg-cream-50 rounded-lg">
                  <span className="text-sm text-gray-600">{ka.discount.finalPrice}</span>
                  <div>
                    {discAmount > 0 && (
                      <span className="text-sm line-through text-gray-400 mr-2">
                        {totalPrice} {ka.common.gel}
                      </span>
                    )}
                    <span className="text-xl font-bold text-primary-700 tabular-nums">
                      {finalPrice} {ka.common.gel}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="payment-amount" className="text-xs font-medium text-gray-700">
                    {ka.payment.paidAmount}
                  </label>
                  <input
                    id="payment-amount"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={paymentAmount}
                    placeholder={String(finalPrice)}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full rounded-lg border border-cream-300 px-3 py-2.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                  <p className="text-xs text-gray-400">{ka.payment.paidAmountHint}</p>
                </div>

                {/* Payment method selector */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-gray-700">{ka.quickInfo.payPrompt}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('Cash')}
                      className={cn(
                        'flex-1 flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors',
                        paymentMethod === 'Cash'
                          ? 'border-primary-500 bg-primary-500 text-white'
                          : 'border-cream-300 text-gray-700 hover:bg-cream-50',
                      )}
                    >
                      <Banknote size={16} />
                      {ka.payment.cash}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('Card')}
                      className={cn(
                        'flex-1 flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors',
                        paymentMethod === 'Card'
                          ? 'border-primary-500 bg-primary-500 text-white'
                          : 'border-cream-300 text-gray-700 hover:bg-cream-50',
                      )}
                    >
                      <CreditCard size={16} />
                      {ka.payment.card}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowPaymentModal(false)}
                    className="flex-1"
                  >
                    {ka.common.cancel}
                  </Button>
                  <Button
                    onClick={submitPaymentModal}
                    isLoading={paymentLoading}
                    disabled={
                      !paymentMethod ||
                      (paymentAmount.trim() !== '' &&
                        (Number.isNaN(Number(paymentAmount)) || Number(paymentAmount) < 0))
                    }
                    className="flex-1"
                  >
                    {ka.common.save}
                  </Button>
                </div>
              </>
            );
          })()}
        </div>
      </Modal>
    </div>
  );
}

// Inline discount management section for the detail page
function DiscountSection({
  appointment,
  onChanged,
}: {
  appointment: AppointmentFull;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState<DiscountPickerValue>({ mode: 'none' });

  const totalPrice = appointment.services?.length
    ? appointment.services.reduce((s, x) => s + x.price, 0)
    : appointment.service.price;

  const startEdit = () => {
    if (appointment.discount) {
      if (appointment.discount.source === 'Manual') {
        setPicker({
          mode: 'manual',
          manual: {
            type: (appointment.discount.type ?? 'Percentage') as 'Percentage' | 'Fixed',
            value: appointment.discount.value ?? 0,
            reason: appointment.discount.reason,
          },
        });
      } else if (appointment.discount.code) {
        setPicker({
          mode: 'code',
          code: appointment.discount.code,
          codeResult: {
            code: appointment.discount.code,
            type: (appointment.discount.type ?? 'Percentage') as 'Percentage' | 'Fixed',
            value: appointment.discount.value ?? 0,
            discountAmount: appointment.discount.amount,
            finalPrice: Math.max(0, totalPrice - appointment.discount.amount),
          },
        });
      } else {
        setPicker({ mode: 'none' });
      }
    } else {
      setPicker({ mode: 'none' });
    }
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (picker.mode === 'none') {
        await api.discounts.remove(appointment.id);
      } else if (picker.mode === 'manual' && picker.manual && picker.manual.value > 0) {
        await api.discounts.applyManual(appointment.id, picker.manual);
      } else if (picker.mode === 'code' && picker.codeResult) {
        // Re-apply existing code via update (already applied if codeResult exists)
        await api.appointments.update(appointment.id, { discountCode: picker.codeResult.code });
      } else {
        toast.error('ფასდაკლება არასწორად არის შევსებული');
        setSaving(false);
        return;
      }
      toast.success(ka.common.success);
      setEditing(false);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <div className="space-y-3">
        <DiscountPicker totalPrice={totalPrice} value={picker} onChange={setPicker} />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditing(false)} className="flex-1">
            {ka.common.cancel}
          </Button>
          <Button onClick={handleSave} isLoading={saving} className="flex-1">
            {ka.common.save}
          </Button>
        </div>
      </div>
    );
  }

  if (appointment.discount) {
    const d = appointment.discount;
    const finalPrice = Math.max(0, totalPrice - d.amount);
    return (
      <div className="p-3 bg-green-50 border border-green-100 rounded-lg space-y-1.5">
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400 flex items-center gap-1">
            <Tag size={12} />
            {ka.discount.discount} (
            {d.source === 'Manual' ? ka.discount.sourceManual : ka.discount.sourceCode})
          </p>
          <button
            type="button"
            onClick={startEdit}
            className="text-xs text-primary-600 hover:text-primary-800"
          >
            <Pencil size={12} className="inline mr-1" />
            {ka.common.edit}
          </button>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-green-800">
            {d.type === 'Percentage' ? `${d.value}%` : `${d.value}₾`}
            {d.code && ` · ${d.code}`}
            {d.reason && ` · ${d.reason}`}
          </span>
          <span className="text-sm font-semibold text-green-700">
            {totalPrice}₾ → {finalPrice}₾ (-{d.amount}₾)
          </span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={startEdit}
      className="w-full flex items-center justify-center gap-2 p-2.5 border border-dashed border-cream-300 rounded-lg text-sm text-gray-500 hover:bg-cream-50 hover:text-primary-700 hover:border-primary-300 transition-colors"
    >
      <Tag size={14} />
      {ka.discount.addDiscount}
    </button>
  );
}
