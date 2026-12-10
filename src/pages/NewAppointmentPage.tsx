import { ArrowLeft, Check, Clock, Minus, Package, Phone, Plus, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BookingTimeline } from '~/components/calendar/BookingTimeline';
import { WeekStrip } from '~/components/calendar/WeekStrip';
import { SpecialistPicker } from '~/components/specialists/SpecialistPicker';
import { useTenant } from '~/components/tenant/TenantProvider';
import { Button } from '~/components/ui/Button';
import { DiscountPicker } from '~/components/ui/DiscountPicker';
import { Input } from '~/components/ui/Input';
import { SegmentedControl } from '~/components/ui/SegmentedControl';
import { Textarea } from '~/components/ui/Textarea';
import type { BusySlot } from '~/components/ui/TimePicker';
import { TimePopupInput } from '~/components/ui/TimePopupInput';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { useDebounce } from '~/lib/hooks/useDebounce';
import { useSettings } from '~/lib/hooks/useSettings';
import { MODULES } from '~/lib/tenant';
import type { Gender, Product, Service, Specialist } from '~/lib/types';

type GenderFilter = 'all' | Gender;

interface ClientInfo {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
}

interface ProductSelection {
  productId: number;
  name: string;
  unit: string;
  quantity: number;
}

interface ServiceWithProducts {
  service: Service;
  products: ProductSelection[];
}

import { localize } from '~/lib/terminology';
import { cn } from '~/lib/utils';
import {
  formatDateGe,
  formatTimeGe,
  tbilisiInputToUtcIso,
  toInputDateValue,
} from '~/lib/utils/date';
import { formatPhoneDisplay, isValidGeorgianPhone } from '~/lib/utils/phone';

type BookingStep = 'phone' | 'specialist' | 'services' | 'datetime' | 'confirm';

const steps: { key: BookingStep; label: string }[] = [
  { key: 'phone', label: ka.booking.step1 },
  { key: 'specialist', label: ka.booking.step2 },
  { key: 'services', label: ka.booking.step3 },
  { key: 'datetime', label: ka.booking.step4 },
  { key: 'confirm', label: ka.booking.step5 },
];

export function NewAppointmentPage() {
  const navigate = useNavigate();
  const { hasModule } = useTenant();
  const productsEnabled = hasModule(MODULES.products);
  const [searchParams] = useSearchParams();
  const settings = useSettings();

  const clientIdParam = searchParams.get('clientId');

  const [step, setStep] = useState<BookingStep>(clientIdParam ? 'specialist' : 'phone');
  const [phone, setPhone] = useState('');
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [clientLoading, setClientLoading] = useState(!!clientIdParam);
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClient, setNewClient] = useState({ firstName: '', lastName: '' });
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [selectedSpecialist, setSelectedSpecialist] = useState<number | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedServices, setSelectedServices] = useState<ServiceWithProducts[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [date, setDate] = useState(searchParams.get('date') || toInputDateValue(new Date()));
  const [time, setTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [endTimeTouched, setEndTimeTouched] = useState(false);
  const [serviceGenderFilter, setServiceGenderFilter] = useState<GenderFilter>('all');
  const [serviceSearch, setServiceSearch] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busySlots, setBusySlots] = useState<BusySlot[]>([]);
  const [discountCode, setDiscountCode] = useState('');
  const [discountResult, setDiscountResult] = useState<
    import('~/lib/types').ValidateDiscountResponse | null
  >(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [discountPicker, setDiscountPicker] = useState<
    import('~/components/ui/DiscountPicker').DiscountPickerValue
  >({ mode: 'none' });

  const debouncedPhone = useDebounce(phone, 500);

  // Fetch client by ID (from clientId query param)
  useEffect(() => {
    if (!clientIdParam) return;
    setClientLoading(true);
    api.clients
      .getById(clientIdParam)
      .then((data) => {
        setClient({
          id: data.id,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          notes: data.notes,
        });
        setPhone(data.phone);
      })
      .catch(() => {
        setStep('phone');
      })
      .finally(() => setClientLoading(false));
  }, [clientIdParam]);

  // Search for client by phone
  useEffect(() => {
    if (clientIdParam) return;
    if (!debouncedPhone || debouncedPhone.replace(/\D/g, '').length < 5) {
      setClient(null);
      setIsNewClient(false);
      return;
    }

    api.clients
      .searchByPhone(debouncedPhone)
      .then((data) => {
        if (data?.id) {
          setClient(data as ClientInfo);
          setIsNewClient(false);
        } else {
          setClient(null);
          if (isValidGeorgianPhone(debouncedPhone)) {
            setIsNewClient(true);
          }
        }
      })
      .catch((err) => console.error(err));
  }, [clientIdParam, debouncedPhone]);

  // Load specialists
  useEffect(() => {
    api.specialists
      .list()
      .then(setSpecialists as (data: unknown) => void)
      .catch((err) => console.error(err));
  }, []);

  // Load services for selected specialist; reset previously chosen services on every change
  useEffect(() => {
    setSelectedServices([]);
    setServiceSearch('');

    if (!selectedSpecialist) {
      setServices([]);
      return;
    }

    api.services
      .list(selectedSpecialist)
      .then((data) => {
        if (Array.isArray(data)) {
          setServices(data.filter((s) => s.isActive) as Service[]);
        }
      })
      .catch((err) => console.error(err));
  }, [selectedSpecialist]);

  // Load products
  useEffect(() => {
    if (!productsEnabled) return;
    api.products
      .list()
      .then((data) => {
        if (Array.isArray(data)) setProducts(data.filter((p: Product) => p.isActive));
      })
      .catch((err) => console.error(err));
  }, [productsEnabled]);

  const canProceedFromPhone = client || (isNewClient && newClient.firstName && newClient.lastName);

  const toggleService = (svc: Service) => {
    setSelectedServices((prev) => {
      const exists = prev.find((s) => s.service.id === svc.id);
      if (exists) return prev.filter((s) => s.service.id !== svc.id);
      return [...prev, { service: svc, products: [] }];
    });
  };

  const addProduct = (serviceId: number, product: Product) => {
    setSelectedServices((prev) =>
      prev.map((s) => {
        if (s.service.id !== serviceId) return s;
        const existing = s.products.find((p) => p.productId === product.id);
        if (existing) return s;
        return {
          ...s,
          products: [
            ...s.products,
            { productId: product.id, name: product.name, unit: product.unit, quantity: 1 },
          ],
        };
      }),
    );
  };

  const removeProduct = (serviceId: number, productId: number) => {
    setSelectedServices((prev) =>
      prev.map((s) => {
        if (s.service.id !== serviceId) return s;
        return { ...s, products: s.products.filter((p) => p.productId !== productId) };
      }),
    );
  };

  const updateProductQuantity = (serviceId: number, productId: number, delta: number) => {
    setSelectedServices((prev) =>
      prev.map((s) => {
        if (s.service.id !== serviceId) return s;
        return {
          ...s,
          products: s.products.map((p) =>
            p.productId === productId ? { ...p, quantity: Math.max(1, p.quantity + delta) } : p,
          ),
        };
      }),
    );
  };

  const totalDuration = selectedServices.reduce((sum, s) => sum + s.service.duration, 0);
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.service.price, 0);

  // Auto-fill endTime when start/duration changes (unless user manually edited it)
  useEffect(() => {
    if (endTimeTouched || !time || totalDuration <= 0) return;
    setEndTime(addMinutesToTime(time, totalDuration));
  }, [time, totalDuration, endTimeTouched]);

  // Fetch existing appointments for the selected date to mark busy slots
  useEffect(() => {
    if (step !== 'datetime' || !date) return;
    let cancelled = false;
    api.appointments
      .list({
        date,
        specialistId: selectedSpecialist ? String(selectedSpecialist) : undefined,
      })
      .then((items) => {
        if (cancelled) return;
        const slots: BusySlot[] = (
          items as Array<{
            status: string;
            startTime: string;
            endTime: string;
            service?: { name?: string };
            specialist?: { color?: string } | null;
            client?: { firstName?: string; lastName?: string } | null;
          }>
        )
          .filter((a) => a.status === 'SCHEDULED' || a.status === 'COMPLETED')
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
  }, [step, date, selectedSpecialist]);

  const endTimeBeforeStart = !!(time && endTime && compareTime(endTime, time) <= 0);

  const selectedSpecialistObj = specialists.find((s) => s.id === selectedSpecialist) ?? null;
  const selectedSpecialistColor = selectedSpecialistObj?.color;
  const specialistWorkingDates = selectedSpecialistObj?.workingDates ?? null;

  // If selected date isn't in specialist's working dates, shift to next available one.
  useEffect(() => {
    if (!specialistWorkingDates || specialistWorkingDates.length === 0) return;
    if (specialistWorkingDates.includes(date)) return;
    const todayIso = toInputDateValue(new Date());
    const future = specialistWorkingDates.filter((d) => d >= todayIso).sort();
    if (future.length > 0) {
      setDate(future[0]);
    }
  }, [date, specialistWorkingDates]);

  const conflictBusy = (() => {
    if (!time || !endTime || endTimeBeforeStart) return null;
    const sM = compareTime(time, '00:00');
    const eM = compareTime(endTime, '00:00');
    for (const b of busySlots) {
      const bs = compareTime(b.start, '00:00');
      const be = compareTime(b.end, '00:00');
      if (sM < be && eM > bs) return b;
    }
    return null;
  })();

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) return;
    setDiscountLoading(true);
    try {
      const result = await api.discounts.validate(discountCode.trim().toUpperCase(), totalPrice);
      setDiscountResult(result);
      toast.success(ka.discount.applied);
    } catch (err) {
      setDiscountResult(null);
      toast.error(err instanceof Error ? err.message : ka.discount.invalid);
    } finally {
      setDiscountLoading(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);

    try {
      let clientId = client?.id;

      if (!clientId && isNewClient) {
        const created = await api.clients.create({
          firstName: newClient.firstName,
          lastName: newClient.lastName,
          phone: phone.replace(/\D/g, ''),
        });
        clientId = created.id;
      }

      await api.appointments.create({
        clientId: clientId!,
        specialistId: selectedSpecialist,
        startTime: tbilisiInputToUtcIso(date, time),
        endTime: endTime ? tbilisiInputToUtcIso(date, endTime) : undefined,
        notes: notes || undefined,
        services: selectedServices.map((s) => ({
          serviceId: s.service.id,
          products:
            s.products.length > 0
              ? s.products.map((p) => ({ productId: p.productId, quantity: p.quantity }))
              : undefined,
        })),
        discountCode:
          discountPicker.mode === 'code' ? (discountPicker.codeResult?.code ?? null) : null,
        manualDiscount: discountPicker.mode === 'manual' ? (discountPicker.manual ?? null) : null,
      });

      toast.success('ჯავშანი წარმატებით შეიქმნა');
      navigate('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'შეცდომა მოხდა');
    } finally {
      setSubmitting(false);
    }
  };

  const currentStepIndex = steps.findIndex((s) => s.key === step);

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
        <h1 className="text-2xl font-bold text-gray-900">{ka.appointment.new}</h1>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-1.5">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <div
              className={cn(
                'w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-medium',
                i < currentStepIndex
                  ? 'bg-primary-500 text-white'
                  : i === currentStepIndex
                    ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-500'
                    : 'bg-cream-200 text-gray-400',
              )}
            >
              {i < currentStepIndex ? <Check size={12} /> : i + 1}
            </div>
            <span
              className={cn(
                'text-xs hidden sm:inline',
                i === currentStepIndex ? 'text-primary-700 font-medium' : 'text-gray-400',
              )}
            >
              {localize(s.label)}
            </span>
            {i < steps.length - 1 && <div className="w-4 sm:w-6 h-px bg-cream-300" />}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-xl border border-cream-200 p-6">
        {/* Step 1: Phone */}
        {step === 'phone' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Phone size={20} className="text-primary-500" />
              <h2 className="text-lg font-semibold">{ka.booking.phonePrompt}</h2>
            </div>

            <Input
              label={ka.client.phone}
              placeholder="5XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoFocus
            />

            {client && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-green-800">
                  {client.firstName} {client.lastName}
                </p>
                <p className="text-xs text-green-600">{formatPhoneDisplay(client.phone)}</p>
              </div>
            )}

            {isNewClient && (
              <div className="space-y-3 p-4 bg-cream-50 rounded-lg">
                <p className="text-sm text-gray-600">{ka.client.new}:</p>
                <Input
                  label={ka.client.firstName}
                  value={newClient.firstName}
                  onChange={(e) => setNewClient({ ...newClient, firstName: e.target.value })}
                />
                <Input
                  label={ka.client.lastName}
                  value={newClient.lastName}
                  onChange={(e) => setNewClient({ ...newClient, lastName: e.target.value })}
                />
              </div>
            )}

            <Button
              onClick={() => setStep('specialist')}
              disabled={!canProceedFromPhone}
              className="w-full"
            >
              {ka.common.next}
            </Button>
          </div>
        )}

        {/* Step 2: Specialist */}
        {step === 'specialist' && (
          <div className="space-y-4">
            {clientIdParam && client && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                <User size={16} className="text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-800">
                    {client.firstName} {client.lastName}
                  </p>
                  <p className="text-xs text-green-600">{formatPhoneDisplay(client.phone)}</p>
                </div>
              </div>
            )}
            <h2 className="text-lg font-semibold">{ka.booking.selectSpecialist}</h2>
            <SpecialistPicker
              specialists={specialists}
              selected={selectedSpecialist}
              onSelect={setSelectedSpecialist}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => (clientIdParam ? navigate(-1) : setStep('phone'))}
                className="flex-1"
              >
                {ka.common.back}
              </Button>
              <Button
                onClick={() => setStep('services')}
                disabled={!selectedSpecialist || (!!clientIdParam && clientLoading)}
                className="flex-1"
              >
                {ka.common.next}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Services (multi-select) + Products */}
        {step === 'services' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{ka.booking.selectServices}</h2>
            {services.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="w-full sm:max-w-xs">
                  <Input
                    type="text"
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    placeholder={ka.booking.searchServices}
                  />
                </div>
                <SegmentedControl
                  name="picker-gender-filter"
                  ariaLabel={ka.service.genderFilter}
                  size="sm"
                  value={serviceGenderFilter}
                  onChange={setServiceGenderFilter}
                  options={[
                    { value: 'all', label: ka.service.genderAll },
                    { value: 'female', label: ka.service.genderFemale },
                    { value: 'male', label: ka.service.genderMale },
                  ]}
                />
              </div>
            )}
            {(() => {
              const q = serviceSearch.trim().toLowerCase();
              const visible = services.filter((s) => {
                const g = s.gender ?? 'unisex';
                const genderOk =
                  serviceGenderFilter === 'all'
                    ? true
                    : g === serviceGenderFilter || g === 'unisex';
                const searchOk =
                  !q ||
                  s.name.toLowerCase().includes(q) ||
                  (s.description ?? '').toLowerCase().includes(q);
                return genderOk && searchOk;
              });
              if (services.length === 0) {
                return <p className="text-sm text-gray-400 text-center py-4">{ka.common.noData}</p>;
              }
              if (visible.length === 0) {
                return (
                  <p className="text-sm text-gray-400 text-center py-4">
                    {localize('ამ ფილტრით სერვისები არ მოიძებნა')}
                  </p>
                );
              }
              const isFiltered = serviceGenderFilter !== 'all';
              const gendered = isFiltered
                ? visible.filter((s) => (s.gender ?? 'unisex') !== 'unisex')
                : visible;
              const unisex = isFiltered
                ? visible.filter((s) => (s.gender ?? 'unisex') === 'unisex')
                : [];

              const renderCard = (svc: Service) => {
                const isSelected = selectedServices.some((s) => s.service.id === svc.id);
                return (
                  <button
                    type="button"
                    key={svc.id}
                    onClick={() => toggleService(svc)}
                    className={cn(
                      'p-4 rounded-lg border text-left transition-colors relative',
                      isSelected
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-cream-200 hover:border-primary-300',
                    )}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-primary-500 rounded-full flex items-center justify-center">
                        <Check size={12} className="text-white" />
                      </div>
                    )}
                    <p className="font-medium text-gray-900 pr-7">{svc.name}</p>
                    {svc.description && (
                      <p className="text-sm text-gray-600 mt-0.5">{svc.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {svc.duration} {ka.service.minutes}
                      </span>
                      <span className="font-medium text-primary-600">
                        {svc.price} {ka.common.gel}
                      </span>
                    </div>
                  </button>
                );
              };

              return (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {gendered.map(renderCard)}
                  </div>
                  {unisex.length > 0 && (
                    <div className="space-y-2 pt-4 border-t border-cream-200">
                      <h3 className="text-sm font-medium text-gray-700">
                        {ka.service.unisexGroup}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {unisex.map(renderCard)}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            {/* Product selection per service */}
            {selectedServices.length > 0 && products.length > 0 && (
              <div className="space-y-3 pt-2">
                <p className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Package size={14} className="text-primary-500" />
                  პროდუქტები
                </p>
                {selectedServices.map((sel) => {
                  // Filter products that belong to this service
                  const serviceProducts = products.filter((p) =>
                    p.serviceIds?.includes(sel.service.id),
                  );
                  if (serviceProducts.length === 0 && sel.products.length === 0) return null;
                  return (
                    <div key={sel.service.id} className="bg-cream-50 rounded-lg p-3 space-y-2">
                      <p className="text-sm font-medium text-gray-800">{sel.service.name}</p>

                      {/* Added products */}
                      {sel.products.map((p) => (
                        <div
                          key={p.productId}
                          className="flex items-center justify-between bg-white rounded-md px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm text-gray-700">{p.name}</p>
                            <p className="text-xs text-gray-400">{p.unit}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateProductQuantity(sel.service.id, p.productId, -1)}
                              className="w-6 h-6 rounded-full bg-cream-200 flex items-center justify-center hover:bg-cream-300"
                            >
                              <Minus size={12} />
                            </button>
                            <span className="text-sm font-medium w-6 text-center">
                              {p.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateProductQuantity(sel.service.id, p.productId, 1)}
                              className="w-6 h-6 rounded-full bg-cream-200 flex items-center justify-center hover:bg-cream-300"
                            >
                              <Plus size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeProduct(sel.service.id, p.productId)}
                              className="ml-1 text-gray-400 hover:text-red-500"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* Add product dropdown — only show products linked to this service */}
                      <ProductDropdown
                        products={serviceProducts.filter(
                          (p) => !sel.products.some((sp) => sp.productId === p.id),
                        )}
                        onSelect={(p) => addProduct(sel.service.id, p)}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {selectedServices.length > 0 && (
              <div className="flex items-center justify-between text-sm bg-cream-50 rounded-lg px-4 py-2">
                <span className="text-gray-500">
                  {selectedServices.length} პროცედურა, {totalDuration} {ka.service.minutes}
                </span>
                <span className="font-semibold text-primary-700">
                  {totalPrice} {ka.common.gel}
                </span>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('specialist')} className="flex-1">
                {ka.common.back}
              </Button>
              <Button
                onClick={() => setStep('datetime')}
                disabled={selectedServices.length === 0}
                className="flex-1"
              >
                {ka.common.next}
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Date & Time */}
        {step === 'datetime' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{ka.booking.selectDateTime}</h2>
            <WeekStrip
              selectedDate={date}
              onDateChange={setDate}
              allowedDates={specialistWorkingDates}
            />
            <BookingTimeline
              date={date}
              workStartHour={settings.workStartHour}
              workEndHour={settings.workEndHour}
              busy={busySlots}
              draftStart={time || null}
              draftEnd={endTime || null}
              totalDuration={totalDuration}
              specialistColor={selectedSpecialistColor}
              onDraftChange={(s, e) => {
                setTime(s);
                setEndTime(e);
                setEndTimeTouched(true);
              }}
            />
            <div className="sticky bottom-0 -mx-6 px-6 pt-3 pb-2 bg-white border-t border-cream-200">
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-500">ხანგრძლივობა (წთ)</span>
                  {time && endTime && !endTimeBeforeStart && (
                    <span className="text-[11px] text-gray-400 tabular-nums">
                      {compareTime(endTime, time)} წთ
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[15, 30, 45, 60, 90, 120, 150, 180].map((mins) => {
                    const active = time && endTime && compareTime(endTime, time) === mins;
                    return (
                      <button
                        type="button"
                        key={mins}
                        onClick={() => {
                          if (!time) return;
                          setEndTime(addMinutesToTime(time, mins));
                          setEndTimeTouched(true);
                        }}
                        disabled={!time}
                        className={cn(
                          'text-xs px-2.5 py-1 rounded-md border tabular-nums transition-colors',
                          active
                            ? 'bg-primary-500 border-primary-500 text-white'
                            : 'bg-white border-cream-200 text-gray-700 hover:border-primary-300 disabled:text-gray-300 disabled:cursor-not-allowed',
                        )}
                      >
                        {mins}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={1}
                    step={5}
                    placeholder="სხვა"
                    disabled={!time}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (!time || !Number.isFinite(v) || v <= 0) return;
                      setEndTime(addMinutesToTime(time, v));
                      setEndTimeTouched(true);
                    }}
                    className="w-16 text-xs px-2 py-1 rounded-md border border-cream-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:bg-gray-50 disabled:text-gray-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label htmlFor="booking-start" className="text-xs text-gray-500 mb-1 block">
                    დაწყება
                  </label>
                  <TimePopupInput
                    id="booking-start"
                    value={time}
                    onChange={(v) => {
                      setTime(v);
                      if (!endTimeTouched && v && totalDuration > 0) {
                        setEndTime(addMinutesToTime(v, totalDuration));
                      }
                    }}
                    minHour={settings.workStartHour}
                    maxHour={settings.workEndHour}
                    step={settings.slotInterval || 15}
                    busy={busySlots}
                    mode="start"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="booking-end" className="text-xs text-gray-500">
                      დასრულება
                    </label>
                    {!endTimeTouched ? (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary-50 text-primary-700 font-medium">
                        {ka.booking.endTimeAuto}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEndTimeTouched(false);
                          if (time && totalDuration > 0) {
                            setEndTime(addMinutesToTime(time, totalDuration));
                          }
                        }}
                        className="text-[11px] text-primary-600 hover:text-primary-700 hover:underline"
                      >
                        {ka.booking.endTimeReset}
                      </button>
                    )}
                  </div>
                  <TimePopupInput
                    id="booking-end"
                    value={endTime}
                    onChange={(v) => {
                      setEndTime(v);
                      setEndTimeTouched(true);
                    }}
                    minHour={settings.workStartHour}
                    maxHour={settings.workEndHour}
                    step={settings.slotInterval || 15}
                    busy={busySlots}
                    mode="end"
                  />
                </div>
              </div>
              {endTimeTouched &&
                time &&
                endTime &&
                !endTimeBeforeStart &&
                (() => {
                  const actual = compareTime(endTime, time);
                  const diff = actual - totalDuration;
                  if (diff === 0) return null;
                  return (
                    <p className="text-xs text-amber-700 mb-2">
                      {ka.booking.endTimeMismatch
                        .replace('{actual}', String(actual))
                        .replace('{expected}', String(totalDuration))}
                    </p>
                  );
                })()}
              {endTimeBeforeStart && (
                <p className="text-xs text-red-600 mb-2">
                  დასრულების დრო უნდა იყოს დაწყების დროის შემდეგ
                </p>
              )}
              {conflictBusy && !endTimeBeforeStart && (
                <p className="text-xs text-red-600 mb-2">
                  კონფლიქტი: {conflictBusy.start}—{conflictBusy.end}
                  {conflictBusy.clientName ? ` (${conflictBusy.clientName})` : ''}
                </p>
              )}
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep('services')} className="flex-1">
                  {ka.common.back}
                </Button>
                <Button
                  onClick={() => setStep('confirm')}
                  disabled={!date || !time || !endTime || endTimeBeforeStart || !!conflictBusy}
                  className="flex-1"
                >
                  {ka.common.next}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 5: Confirm */}
        {step === 'confirm' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{ka.booking.summary}</h2>

            <div className="space-y-3 bg-cream-50 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <User size={16} className="text-gray-400" />
                <span className="text-sm">
                  {client
                    ? `${client.firstName} ${client.lastName}`
                    : `${newClient.firstName} ${newClient.lastName}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone size={16} className="text-gray-400" />
                <span className="text-sm">{formatPhoneDisplay(phone)}</span>
              </div>
              {selectedSpecialist && (
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{
                      backgroundColor:
                        specialists.find((s) => s.id === selectedSpecialist)?.color || '#8b6f5c',
                    }}
                  />
                  <span className="text-sm font-medium">
                    {specialists.find((s) => s.id === selectedSpecialist)?.name}
                  </span>
                </div>
              )}
              <div className="space-y-2">
                {selectedServices.map((sel) => (
                  <div key={sel.service.id}>
                    <div className="text-sm">
                      <span className="font-medium">{sel.service.name}</span>{' '}
                      <span className="text-gray-500">
                        ({sel.service.duration} {ka.service.minutes}, {sel.service.price}{' '}
                        {ka.common.gel})
                      </span>
                    </div>
                    {sel.products.length > 0 && (
                      <div className="ml-4 mt-1 space-y-0.5">
                        {sel.products.map((p) => (
                          <p key={p.productId} className="text-xs text-gray-500">
                            <Package size={10} className="inline mr-1" />
                            {p.name}: {p.quantity} {p.unit}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {(() => {
                const dp = discountPicker;
                let discAmount = 0;
                let discLabel: string | null = null;
                if (dp.mode === 'code' && dp.codeResult) {
                  discAmount = dp.codeResult.discountAmount;
                  discLabel = `🏷 ${dp.codeResult.code} (${dp.codeResult.type === 'Percentage' ? `${dp.codeResult.value}%` : `${dp.codeResult.value}₾`})`;
                } else if (dp.mode === 'manual' && dp.manual && dp.manual.value > 0) {
                  discAmount =
                    dp.manual.type === 'Percentage'
                      ? Math.round(((totalPrice * dp.manual.value) / 100) * 100) / 100
                      : Math.min(dp.manual.value, totalPrice);
                  discLabel = `🏷 ${ka.discount.manualDiscount}: ${dp.manual.type === 'Percentage' ? `${dp.manual.value}%` : `${dp.manual.value}₾`}${dp.manual.reason ? ` (${dp.manual.reason})` : ''}`;
                }
                const finalPrice = Math.max(0, totalPrice - discAmount);
                return (
                  <>
                    <div className="flex items-center justify-between pt-2 border-t border-cream-200">
                      <span className="text-sm text-gray-500">
                        {totalDuration} {ka.service.minutes}
                      </span>
                      <div className="text-right">
                        {discAmount > 0 ? (
                          <div>
                            <span className="text-sm line-through text-gray-400 mr-2">
                              {totalPrice} {ka.common.gel}
                            </span>
                            <span className="text-sm font-bold text-primary-700">
                              {finalPrice} {ka.common.gel}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm font-bold text-primary-700">
                            {totalPrice} {ka.common.gel}
                          </span>
                        )}
                      </div>
                    </div>
                    {discAmount > 0 && discLabel && (
                      <div className="flex items-center justify-between text-xs bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                        <span className="text-green-700 font-medium">{discLabel}</span>
                        <span className="text-green-700 font-semibold">
                          -{discAmount} {ka.common.gel}
                        </span>
                      </div>
                    )}
                  </>
                );
              })()}
              <div className="text-sm">
                {formatDateGe(new Date(`${date}T${time}:00`))},{' '}
                {formatTimeGe(new Date(`${date}T${time}:00`))}
                {endTime && (
                  <>
                    {' — '}
                    {formatTimeGe(new Date(`${date}T${endTime}:00`))}
                  </>
                )}
              </div>
            </div>

            <DiscountPicker
              totalPrice={totalPrice}
              value={discountPicker}
              onChange={setDiscountPicker}
            />

            <Textarea
              label={ka.appointment.notes}
              placeholder="დამატებითი ინფორმაცია..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep('datetime')} className="flex-1">
                {ka.common.back}
              </Button>
              <Button onClick={handleSubmit} isLoading={submitting} className="flex-1">
                {ka.common.confirm}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const total = Math.min(23 * 60 + 59, h * 60 + m + minutes);
  const newH = Math.floor(total / 60);
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

function compareTime(a: string, b: string): number {
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  return ah * 60 + am - (bh * 60 + bm);
}

function ProductDropdown({
  products,
  onSelect,
}: {
  products: Product[];
  onSelect: (product: Product) => void;
}) {
  const [open, setOpen] = useState(false);

  if (products.length === 0) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 font-medium"
      >
        <Plus size={12} />
        პროდუქტის დამატება
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-10 bg-white border border-cream-200 rounded-lg shadow-lg max-h-48 overflow-y-auto w-56">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelect(p);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-cream-50 transition-colors"
            >
              <span className="text-gray-800">{p.name}</span>
              {p.brand && <span className="text-gray-400 text-xs ml-1">({p.brand})</span>}
              <span className="text-xs text-gray-400 block">
                {p.stockQuantity} {p.unit} მარაგში
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
