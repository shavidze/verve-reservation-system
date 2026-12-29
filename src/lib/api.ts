import { tenantHeaders } from '~/lib/tenant';
import {
  API_URL,
  type BackendAdminReviewDto,
  type BackendAppointmentDetailDto,
  type BackendAppointmentDto,
  type BackendClientDetailDto,
  type BackendClientDto,
  BackendError,
  type BackendProductDto,
  type BackendPublicReviewDto,
  type BackendServiceDto,
  type BackendSettingDto,
  type BackendSmsQueueStatusDto,
  type BackendSpecialistDetailDto,
  type BackendSpecialistDto,
  type DoctorIdentityDto,
  type EhrClassificationRow,
  type EhrConnectionDto,
  fetchBackend,
  fetchBackendPaged,
  normalizeGender,
  normalizeStatus,
  type PagedResult,
  type PatientIdentityDto,
  type SaveDoctorIdentityRequest,
  type SaveVisitRecordRequest,
  type ServiceCodeDto,
  toPascalStatus,
  type VisitRecordAccessLogDto,
  type VisitRecordDetailDto,
  type VisitRecordListItemDto,
  type VisitRecordState,
  type VisitRecordSummaryDto,
} from './api-client';

// --- Analytics types ---

export interface TopClientDto {
  clientId: number;
  clientName: string;
  clientPhone: string;
  appointmentCount: number;
  totalRevenue: number;
  lastVisit: string;
}

export interface TopClientAppointmentDto {
  appointmentId: number;
  clientId: number;
  serviceName: string;
  specialistName: string | null;
  startTime: string;
  amount: number;
  paymentMethod: string | null;
}

export interface PassiveClientDto {
  clientId: number;
  clientName: string;
  clientPhone: string;
  lastVisit: string;
  totalAppointments: number;
  daysSinceLastVisit: number;
}

export interface EpilationReminderDto {
  clientId: number;
  clientName: string;
  clientPhone: string;
  appointmentId: number;
  lastVisit: string;
  serviceName: string;
  specialistName: string | null;
  daysSinceLastVisit: number;
  daysUntilDue: number;
}

export interface SpecialistPerformanceDto {
  specialistId: number;
  specialistName: string;
  specialistColor: string | null;
  completedCount: number;
  cancelledCount: number;
  noShowCount: number;
  totalRevenue: number;
  uniqueClients: number;
  workingDays: number;
}

export interface ClientRetentionStatsDto {
  totalClients: number;
  oneTimeClients: number;
  repeatClients: number;
  lostClients: number;
}

export interface VisitCountBucketDto {
  visits: number;
  isOrMore: boolean;
  clients: number;
}

export interface SpecialistRetentionDto extends ClientRetentionStatsDto {
  specialistId: number;
  specialistName: string;
  specialistColor: string | null;
}

export interface LostClientDto {
  clientId: number;
  clientName: string;
  clientPhone: string;
  visitDate: string;
  serviceName: string;
  specialistName: string | null;
}

export interface ClientRetentionResult {
  summary: ClientRetentionStatsDto;
  distribution: VisitCountBucketDto[];
  bySpecialist: SpecialistRetentionDto[];
  lostClients: LostClientDto[];
}

// --- Enrichment helpers (moved from Next.js proxy routes) ---

function enrichAppointments(
  appointments: BackendAppointmentDto[],
  serviceMap: Map<number, BackendServiceDto>,
) {
  return appointments.map((apt) => {
    const nameParts = apt.clientName.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    const svc = serviceMap.get(apt.serviceId);

    return {
      id: apt.id,
      clientId: apt.clientId,
      serviceId: apt.serviceId,
      specialistId: apt.specialistId,
      startTime: apt.startTime,
      endTime: apt.endTime,
      isEndTimeAuto: apt.isEndTimeAuto,
      status: normalizeStatus(apt.status),
      notes: apt.notes,
      paymentMethod: apt.paymentMethod,
      paymentAmount: apt.paymentAmount,
      paidAt: apt.paidAt,
      createdAt: apt.createdAt,
      totalPrice: apt.totalPrice,
      discountAmount: apt.discountAmount,
      client: {
        id: apt.clientId,
        firstName,
        lastName,
        phone: '',
      },
      service: svc
        ? {
            id: svc.id,
            name: svc.name,
            duration: svc.duration,
            price: svc.price,
            description: svc.description,
            gender: normalizeGender(svc.gender),
            isActive: svc.isActive,
          }
        : { id: apt.serviceId, name: apt.serviceName },
      specialist: apt.specialistId
        ? {
            id: apt.specialistId,
            name: apt.specialistName,
            color: apt.specialistColor,
          }
        : null,
    };
  });
}

function toNestedDetail(detail: BackendAppointmentDetailDto) {
  return {
    id: detail.id,
    clientId: detail.clientId,
    serviceId: detail.serviceId,
    specialistId: detail.specialistId,
    startTime: detail.startTime,
    endTime: detail.endTime,
    isEndTimeAuto: detail.isEndTimeAuto,
    status: normalizeStatus(detail.status),
    notes: detail.notes,
    paymentMethod: detail.paymentMethod,
    paymentAmount: detail.paymentAmount,
    paidAt: detail.paidAt,
    createdAt: detail.createdAt,
    updatedAt: detail.updatedAt,
    client: {
      id: detail.clientId,
      firstName: detail.clientFirstName,
      lastName: detail.clientLastName,
      phone: detail.clientPhone,
    },
    service: {
      id: detail.serviceId,
      name: detail.serviceName,
      duration: detail.serviceDuration,
      price: detail.servicePrice,
    },
    specialist: detail.specialistId
      ? {
          id: detail.specialistId,
          name: detail.specialistName,
          color: detail.specialistColor,
        }
      : null,
    services: (detail.services || []).map((s) => ({
      id: s.id,
      serviceId: s.serviceId,
      serviceName: s.serviceName,
      serviceDescription: s.serviceDescription ?? null,
      price: s.price,
      duration: s.duration,
      products: (s.products || []).map((p) => ({
        id: p.id,
        productId: p.productId,
        productName: p.productName,
        unit: p.unit,
        quantity: p.quantity,
        unitPrice: p.unitPrice,
      })),
    })),
    reminders: (detail.reminders || []).map((r) => ({
      id: r.id,
      type: r.type,
      scheduledAt: r.scheduledAt,
      status: normalizeStatus(r.status),
      sentAt: r.sentAt,
    })),
    discount:
      detail.discountAmount !== null && detail.discountAmount !== undefined
        ? {
            amount: detail.discountAmount,
            code: detail.discountCode,
            source: detail.discountSource,
            type: detail.discountType,
            value: detail.discountValue,
            reason: detail.discountReason,
          }
        : null,
  };
}

// --- API service ---

export const api = {
  appointments: {
    async list(
      filters: {
        date?: string;
        startDate?: string;
        endDate?: string;
        status?: string;
        clientId?: string;
        specialistId?: string;
        serviceId?: string;
      } = {},
    ) {
      let appointments: BackendAppointmentDto[];

      if (filters.startDate && filters.endDate) {
        let url = `/api/appointments/calendar?startDate=${filters.startDate}&endDate=${filters.endDate}`;
        if (filters.specialistId) url += `&specialistId=${filters.specialistId}`;
        if (filters.status) url += `&status=${toPascalStatus(filters.status)}`;
        appointments = await fetchBackend<BackendAppointmentDto[]>(url);
      } else if (filters.date) {
        let url = `/api/appointments/calendar?startDate=${filters.date}&endDate=${filters.date}`;
        if (filters.specialistId) url += `&specialistId=${filters.specialistId}`;
        if (filters.status) url += `&status=${toPascalStatus(filters.status)}`;
        appointments = await fetchBackend<BackendAppointmentDto[]>(url);
      } else {
        const params = new URLSearchParams({ pageSize: '200' });
        if (filters.status) params.set('status', toPascalStatus(filters.status));
        if (filters.clientId) params.set('clientId', filters.clientId);
        if (filters.specialistId) params.set('specialistId', filters.specialistId);
        if (filters.serviceId) params.set('serviceId', filters.serviceId);
        appointments = await fetchBackendPaged<BackendAppointmentDto>(
          `/api/appointments?${params}`,
        );
      }

      if (filters.serviceId && (filters.date || (filters.startDate && filters.endDate))) {
        const sid = Number(filters.serviceId);
        appointments = appointments.filter((a) => a.serviceId === sid);
      }

      const rawServices = await fetchBackend<BackendServiceDto[]>('/api/services');
      const services = rawServices.map((s) => ({ ...s, gender: normalizeGender(s.gender) }));
      const serviceMap = new Map(services.map((s) => [s.id, s]));

      return enrichAppointments(appointments, serviceMap);
    },

    async listPaged(
      filters: {
        status?: string;
        specialistId?: string;
        startDate?: string;
        endDate?: string;
        sortBy?: 'startTime' | 'createdAt';
        sortDir?: 'asc' | 'desc';
      } = {},
      page = 1,
      pageSize = 20,
    ) {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (filters.status) params.set('status', toPascalStatus(filters.status));
      if (filters.specialistId) params.set('specialistId', filters.specialistId);
      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      if (filters.sortBy) params.set('sortBy', filters.sortBy);
      if (filters.sortDir) params.set('sortDir', filters.sortDir);

      const paged = await fetchBackend<{
        items: BackendAppointmentDto[];
        totalCount: number;
        page: number;
        pageSize: number;
      }>(`/api/appointments?${params}`);

      const rawServices = await fetchBackend<BackendServiceDto[]>('/api/services');
      const services = rawServices.map((s) => ({ ...s, gender: normalizeGender(s.gender) }));
      const serviceMap = new Map(services.map((s) => [s.id, s]));

      return {
        items: enrichAppointments(paged.items, serviceMap),
        totalCount: paged.totalCount,
        page: paged.page,
        pageSize: paged.pageSize,
      };
    },

    async getById(id: string | number) {
      const detail = await fetchBackend<BackendAppointmentDetailDto>(`/api/appointments/${id}`);
      return toNestedDetail(detail);
    },

    async create(data: {
      clientId: number;
      specialistId?: number | null;
      startTime: string;
      endTime?: string | null;
      notes?: string | null;
      serviceId?: number | null;
      services?:
        | { serviceId: number; products?: { productId: number; quantity: number }[] }[]
        | null;
      discountCode?: string | null;
      manualDiscount?: import('~/lib/types').ManualDiscount | null;
    }) {
      const created = await fetchBackend<BackendAppointmentDto>('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          clientId: data.clientId,
          specialistId: data.specialistId || null,
          startTime: data.startTime,
          endTime: data.endTime || null,
          notes: data.notes || null,
          serviceId: data.serviceId || null,
          services: data.services || null,
          discountCode: data.discountCode || null,
          manualDiscount: data.manualDiscount || null,
        }),
      });

      const allServices = (await fetchBackend<BackendServiceDto[]>('/api/services')).map((s) => ({
        ...s,
        gender: normalizeGender(s.gender),
      }));
      const serviceMap = new Map(allServices.map((s) => [s.id, s]));
      return enrichAppointments([created], serviceMap)[0];
    },

    async update(
      id: string | number,
      data: {
        status?: string;
        notes?: string;
        startTime?: string;
        endTime?: string;
        isEndTimeAuto?: boolean;
        serviceId?: number;
        specialistId?: number;
        paymentMethod?: string;
        services?: { serviceId: number }[];
        discountCode?: string | null;
        manualDiscount?: import('~/lib/types').ManualDiscount | null;
        removeDiscount?: boolean;
      },
    ) {
      await fetchBackend<BackendAppointmentDto>(`/api/appointments/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: data.status ? toPascalStatus(data.status) : null,
          notes: data.notes !== undefined ? data.notes : null,
          startTime: data.startTime || null,
          endTime: data.endTime || null,
          isEndTimeAuto: data.isEndTimeAuto ?? null,
          serviceId: data.serviceId ? Number(data.serviceId) : null,
          specialistId: data.specialistId ? Number(data.specialistId) : null,
          paymentMethod: data.paymentMethod || null,
          services: data.services || null,
          discountCode: data.discountCode ?? null,
          manualDiscount: data.manualDiscount ?? null,
          removeDiscount: data.removeDiscount ?? false,
        }),
      });

      const detail = await fetchBackend<BackendAppointmentDetailDto>(`/api/appointments/${id}`);
      return toNestedDetail(detail);
    },

    async getHistory(id: string | number) {
      const items = await fetchBackend<
        {
          id: number;
          appointmentId: number;
          batchId: string;
          fieldName: string;
          oldValue: string | null;
          newValue: string | null;
          changedByUserId: number;
          changedByName: string;
          changedAt: string;
        }[]
      >(`/api/appointments/${id}/history`);

      // Group by batchId
      const groupMap = new Map<
        string,
        {
          batchId: string;
          changedByName: string;
          changedAt: string;
          changes: { fieldName: string; oldValue: string | null; newValue: string | null }[];
        }
      >();

      for (const item of items) {
        if (!groupMap.has(item.batchId)) {
          groupMap.set(item.batchId, {
            batchId: item.batchId,
            changedByName: item.changedByName,
            changedAt: item.changedAt,
            changes: [],
          });
        }
        groupMap.get(item.batchId)!.changes.push({
          fieldName: item.fieldName,
          oldValue: item.oldValue,
          newValue: item.newValue,
        });
      }

      return Array.from(groupMap.values());
    },

    async delete(id: string | number) {
      await fetchBackend<boolean>(`/api/appointments/${id}`, { method: 'DELETE' });
    },
  },

  clients: {
    async list(query?: string) {
      const search = query ? `&search=${encodeURIComponent(query)}` : '';
      return fetchBackendPaged<BackendClientDto>(`/api/clients?pageSize=100${search}`);
    },

    async searchByPhone(phone: string) {
      const digits = phone.replace(/\D/g, '');
      const results = await fetchBackend<BackendClientDto[]>(
        `/api/clients/search?phone=${encodeURIComponent(digits)}`,
      );
      return results[0] || null;
    },

    async getById(id: string | number) {
      const [client, appointments, rawServices] = await Promise.all([
        fetchBackend<BackendClientDetailDto>(`/api/clients/${id}`),
        fetchBackendPaged<BackendAppointmentDto>(`/api/appointments?clientId=${id}&pageSize=200`),
        fetchBackend<BackendServiceDto[]>('/api/services'),
      ]);

      const services = rawServices.map((s) => ({ ...s, gender: normalizeGender(s.gender) }));
      const serviceMap = new Map(services.map((s) => [s.id, s]));

      const enrichedAppointments = appointments.map((apt) => {
        const svc = serviceMap.get(apt.serviceId);
        return {
          id: apt.id,
          clientId: apt.clientId,
          serviceId: apt.serviceId,
          startTime: apt.startTime,
          endTime: apt.endTime,
          status: normalizeStatus(apt.status),
          notes: apt.notes,
          createdAt: apt.createdAt,
          service: svc
            ? {
                id: svc.id,
                name: svc.name,
                duration: svc.duration,
                price: svc.price,
                description: svc.description,
                isActive: svc.isActive,
              }
            : null,
        };
      });

      return {
        id: client.id,
        firstName: client.firstName,
        lastName: client.lastName,
        phone: client.phone,
        notes: client.notes,
        createdAt: client.createdAt,
        updatedAt: client.updatedAt,
        appointments: enrichedAppointments,
      };
    },

    async create(data: { firstName: string; lastName: string; phone: string; notes?: string }) {
      const digits = data.phone.replace(/\D/g, '');
      return fetchBackend<BackendClientDto>('/api/clients', {
        method: 'POST',
        body: JSON.stringify({ ...data, phone: digits, notes: data.notes || null }),
      });
    },

    async update(
      id: string | number,
      data: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        notes?: string;
      },
    ) {
      return fetchBackend<BackendClientDetailDto>(`/api/clients/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          firstName: data.firstName || null,
          lastName: data.lastName || null,
          phone: data.phone || null,
          notes: data.notes !== undefined ? data.notes : null,
        }),
      });
    },

    async delete(id: string | number) {
      await fetchBackend<boolean>(`/api/clients/${id}`, { method: 'DELETE' });
    },
  },

  services: {
    async list(specialistId?: string | number) {
      const url = specialistId ? `/api/specialists/${specialistId}/services` : '/api/services';
      const services = await fetchBackend<BackendServiceDto[]>(url);
      return services.map((s) => ({ ...s, gender: normalizeGender(s.gender) }));
    },

    async create(data: {
      name: string;
      duration: number;
      price: number;
      description?: string;
      gender?: 'unisex' | 'female' | 'male';
      specialistIds?: number[];
    }) {
      const created = await fetchBackend<BackendServiceDto>('/api/services', {
        method: 'POST',
        body: JSON.stringify({
          name: data.name,
          duration: Number(data.duration),
          price: Number(data.price),
          description: data.description || null,
          gender: data.gender ?? null,
          specialistIds: data.specialistIds || null,
        }),
      });
      return { ...created, gender: normalizeGender(created.gender) };
    },

    async update(
      id: string | number,
      data: {
        name?: string;
        duration?: number;
        price?: number;
        description?: string;
        gender?: 'unisex' | 'female' | 'male';
        isActive?: boolean;
        sortOrder?: number;
        specialistIds?: number[];
      },
    ) {
      const updated = await fetchBackend<BackendServiceDto>(`/api/services/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: data.name || null,
          duration: data.duration ? Number(data.duration) : null,
          price: data.price !== undefined ? Number(data.price) : null,
          description: data.description !== undefined ? data.description : null,
          gender: data.gender ?? null,
          isActive: data.isActive !== undefined ? data.isActive : null,
          sortOrder: data.sortOrder !== undefined ? Number(data.sortOrder) : null,
          specialistIds: data.specialistIds ?? null,
        }),
      });
      return { ...updated, gender: normalizeGender(updated.gender) };
    },

    async delete(id: string | number) {
      await fetchBackend<boolean>(`/api/services/${id}`, { method: 'DELETE' });
    },
  },

  specialists: {
    async list(activeOnly = true) {
      return fetchBackend<BackendSpecialistDto[]>(`/api/specialists?activeOnly=${activeOnly}`);
    },

    async get(id: string | number) {
      return fetchBackend<BackendSpecialistDetailDto>(`/api/specialists/${id}`);
    },

    async create(data: {
      firstName: string;
      lastName: string;
      phone: string;
      specialty?: string | null;
      color: string;
      workingDates: string[];
      serviceIds: number[];
      sortOrder?: number;
      commissionRate?: number;
    }) {
      return fetchBackend<BackendSpecialistDto>('/api/specialists', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async update(
      id: string | number,
      data: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        specialty?: string | null;
        color?: string;
        isActive?: boolean;
        sortOrder?: number;
        commissionRate?: number;
        workingDates?: string[];
        serviceIds?: number[];
      },
    ) {
      return fetchBackend<BackendSpecialistDto>(`/api/specialists/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async delete(id: string | number) {
      await fetchBackend<boolean>(`/api/specialists/${id}`, { method: 'DELETE' });
    },
  },

  products: {
    async list() {
      return fetchBackend<BackendProductDto[]>('/api/products');
    },

    async create(data: Record<string, unknown> & { serviceIds?: number[] }) {
      return fetchBackend<BackendProductDto>('/api/products', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async update(id: string | number, data: Record<string, unknown> & { serviceIds?: number[] }) {
      return fetchBackend<BackendProductDto>(`/api/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async updateStock(id: string | number, adjustment: number) {
      await fetchBackend(`/api/products/${id}/stock`, {
        method: 'POST',
        body: JSON.stringify({ adjustment }),
      });
    },

    async delete(id: string | number) {
      await fetchBackend(`/api/products/${id}`, { method: 'DELETE' });
    },
  },

  payments: {
    async getUnpaid(filters: { specialistId?: string; startDate?: string; endDate?: string } = {}) {
      const params = new URLSearchParams();
      if (filters.specialistId) params.set('specialistId', filters.specialistId);
      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      const qs = params.toString();
      return fetchBackend<
        {
          id: number;
          clientName: string;
          specialistName: string | null;
          startTime: string;
          endTime: string;
          totalAmount: number;
          serviceNames: string;
        }[]
      >(`/api/payments/unpaid${qs ? `?${qs}` : ''}`);
    },

    async markPaid(appointmentId: number, paymentMethod: 'Cash' | 'Card', amount?: number) {
      await fetchBackend('/api/payments/mark', {
        method: 'POST',
        body: JSON.stringify({ appointmentId, paymentMethod, amount }),
      });
    },

    async batchMarkPaid(appointmentIds: number[], paymentMethod: 'Cash' | 'Card') {
      await fetchBackend('/api/payments/batch-mark', {
        method: 'POST',
        body: JSON.stringify({ appointmentIds, paymentMethod }),
      });
    },

    async getPaid(filters: { specialistId?: string; startDate?: string; endDate?: string } = {}) {
      const params = new URLSearchParams({ pageSize: '200', status: 'Completed' });
      if (filters.specialistId) params.set('specialistId', filters.specialistId);
      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      const items = await fetchBackendPaged<BackendAppointmentDto>(`/api/appointments?${params}`);
      return items
        .filter((a) => a.paymentMethod)
        .map((a) => ({
          id: a.id,
          clientName: a.clientName,
          specialistName: a.specialistName,
          startTime: a.startTime,
          totalAmount: a.paymentAmount ?? 0,
          serviceNames: a.serviceName,
          paymentMethod: a.paymentMethod as string,
          specialistShareGross: a.specialistShareGross,
          specialistShareNet: a.specialistShareNet,
        }));
    },
  },

  analytics: {
    async getTopClients(filters: { startDate: string; endDate: string; top?: number }) {
      const params = new URLSearchParams();
      params.set('startDate', filters.startDate);
      params.set('endDate', filters.endDate);
      if (filters.top) params.set('top', String(filters.top));
      return fetchBackend<{
        clients: TopClientDto[];
        appointments: TopClientAppointmentDto[];
      }>(`/api/analytics/top-clients?${params}`);
    },

    async getPassiveClients(inactiveDays = 30) {
      return fetchBackend<PassiveClientDto[]>(
        `/api/analytics/passive-clients?inactiveDays=${inactiveDays}`,
      );
    },

    async getSpecialistPerformance(filters: { startDate: string; endDate: string }) {
      const params = new URLSearchParams();
      params.set('startDate', filters.startDate);
      params.set('endDate', filters.endDate);
      return fetchBackend<SpecialistPerformanceDto[]>(
        `/api/analytics/specialist-performance?${params}`,
      );
    },

    async getClientRetention(filters: {
      startDate: string;
      endDate: string;
      specialistId?: string;
      serviceIds?: number[];
    }) {
      const params = new URLSearchParams();
      params.set('startDate', filters.startDate);
      params.set('endDate', filters.endDate);
      if (filters.specialistId) params.set('specialistId', filters.specialistId);
      for (const id of filters.serviceIds ?? []) params.append('serviceIds', String(id));
      return fetchBackend<ClientRetentionResult>(`/api/analytics/client-retention?${params}`);
    },
  },

  reports: {
    async get(
      filters: {
        type?: string;
        startDate?: string;
        endDate?: string;
        specialistId?: string;
        paymentMethod?: string;
      } = {},
    ) {
      const params = new URLSearchParams();
      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      if (filters.specialistId) params.set('specialistId', filters.specialistId);
      if (filters.paymentMethod) params.set('paymentMethod', filters.paymentMethod);

      const qs = params.toString();
      const type = filters.type || 'full';
      let endpoint: string;

      switch (type) {
        case 'revenue':
          endpoint = '/api/reports/revenue';
          break;
        case 'procedures':
          endpoint = '/api/reports/procedures';
          break;
        case 'products':
          endpoint = '/api/reports/product-usage';
          break;
        default:
          endpoint = '/api/reports/full';
      }

      return fetchBackend(`${endpoint}${qs ? `?${qs}` : ''}`);
    },
  },

  settings: {
    async getAll() {
      const settings = await fetchBackend<BackendSettingDto[]>('/api/settings');
      const result: Record<string, string> = {};
      for (const s of settings) {
        result[s.key] = s.value;
      }
      return result;
    },

    async update(settings: Record<string, string>) {
      await Promise.all(
        Object.entries(settings).map(([key, value]) =>
          fetchBackend<BackendSettingDto>(`/api/settings/${encodeURIComponent(key)}`, {
            method: 'PUT',
            body: JSON.stringify({ value: String(value) }),
          }),
        ),
      );
    },
  },

  sms: {
    async getStatus() {
      const status = await fetchBackend<BackendSmsQueueStatusDto>('/api/sms/status');
      return {
        pending: status.pendingCount,
        queued: status.queuedCount,
        sent: status.sentToday,
        failed: status.failedToday,
      };
    },

    async process() {
      await fetchBackend<boolean>('/api/sms/process', { method: 'POST' });
    },

    async getTemplate(type: 'DailySweep' | 'HoursBefore' | 'DayBefore' = 'DailySweep') {
      return fetchBackend<{ type: string; template: string; clinicName: string }>(
        `/api/sms/template/${type}`,
      );
    },

    async sendReminders(
      appointmentIds: number[],
      type: 'DailySweep' | 'HoursBefore' | 'DayBefore' = 'DailySweep',
    ) {
      return fetchBackend<{
        sent: number;
        failed: number;
        skippedNoPhone: number;
        skippedNotFound: number;
        errors: string[];
      }>('/api/sms/reminders/send-now', {
        method: 'POST',
        body: JSON.stringify({ appointmentIds, type }),
      });
    },
  },

  discounts: {
    async list() {
      return fetchBackend<import('~/lib/types').DiscountCode[]>('/api/discounts');
    },

    async create(data: {
      type: 'Percentage' | 'Fixed';
      value: number;
      code?: string | null;
      maxUses?: number | null;
      expiresAt?: string | null;
    }) {
      return fetchBackend<import('~/lib/types').DiscountCode>('/api/discounts', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async deactivate(id: number) {
      await fetchBackend<boolean>(`/api/discounts/${id}`, { method: 'DELETE' });
    },

    async validate(code: string, totalPrice: number) {
      return fetchBackend<import('~/lib/types').ValidateDiscountResponse>(
        '/api/discounts/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code, totalPrice }),
        },
      );
    },

    async applyManual(
      appointmentId: number | string,
      manual: import('~/lib/types').ManualDiscount,
    ) {
      await fetchBackend<boolean>(`/api/appointments/${appointmentId}/discount`, {
        method: 'POST',
        body: JSON.stringify(manual),
      });
    },

    async remove(appointmentId: number | string) {
      await fetchBackend<boolean>(`/api/appointments/${appointmentId}/discount`, {
        method: 'DELETE',
      });
    },

    async report(startDate: string, endDate: string) {
      const qs = new URLSearchParams({ startDate, endDate }).toString();
      return fetchBackend<import('~/lib/types').DiscountReport>(`/api/discounts/report?${qs}`);
    },
  },

  reviews: {
    async getPublic(token: string) {
      return fetchBackend<BackendPublicReviewDto>(
        `/api/public/reviews/${encodeURIComponent(token)}`,
      );
    },

    async submitPublic(token: string, data: { rating: number; comment?: string }) {
      return fetchBackend<boolean>(`/api/public/reviews/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: JSON.stringify({ rating: data.rating, comment: data.comment || null }),
      });
    },

    async listPaged(page = 1, pageSize = 20) {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      return fetchBackend<{
        items: BackendAdminReviewDto[];
        totalCount: number;
        page: number;
        pageSize: number;
      }>(`/api/reviews?${params}`);
    },
  },

  epilationReminders: {
    async listDue() {
      return fetchBackend<EpilationReminderDto[]>('/api/epilation-reminders');
    },

    async markCalled(appointmentId: number) {
      return fetchBackend<boolean>(`/api/epilation-reminders/${appointmentId}/called`, {
        method: 'POST',
      });
    },
  },

  visitRecords: {
    async list(filters: { state: VisitRecordState; page: number; search: string }) {
      const params = new URLSearchParams({ state: filters.state, page: String(filters.page) });
      if (filters.search) params.set('search', filters.search);
      return fetchBackend<PagedResult<VisitRecordListItemDto>>(`/api/visit-records?${params}`);
    },

    async summary() {
      return fetchBackend<VisitRecordSummaryDto>('/api/visit-records/summary');
    },

    async get(appointmentId: number) {
      return fetchBackend<VisitRecordDetailDto>(`/api/visit-records/${appointmentId}`);
    },

    async save(appointmentId: number, data: SaveVisitRecordRequest) {
      return fetchBackend<VisitRecordDetailDto>(`/api/visit-records/${appointmentId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async markSubmitted(appointmentId: number, externalNumber: string) {
      return fetchBackend<VisitRecordDetailDto>(`/api/visit-records/${appointmentId}/submitted`, {
        method: 'POST',
        body: JSON.stringify({ externalNumber }),
      });
    },

    async markExempt(appointmentId: number, reason: string) {
      return fetchBackend<VisitRecordDetailDto>(`/api/visit-records/${appointmentId}/exempt`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
    },

    async reopen(appointmentId: number) {
      return fetchBackend<VisitRecordDetailDto>(`/api/visit-records/${appointmentId}/reopen`, {
        method: 'POST',
      });
    },

    async getPatient(clientId: number) {
      return fetchBackend<PatientIdentityDto>(`/api/visit-records/patients/${clientId}`);
    },

    async savePatient(clientId: number, data: PatientIdentityDto) {
      return fetchBackend<PatientIdentityDto>(`/api/visit-records/patients/${clientId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async accessLog(filters: { page: number; changesOnly: boolean }) {
      const params = new URLSearchParams({
        page: String(filters.page),
        changesOnly: String(filters.changesOnly),
      });
      return fetchBackend<PagedResult<VisitRecordAccessLogDto>>(
        `/api/visit-records/access-log?${params}`,
      );
    },

    async doctors() {
      return fetchBackend<DoctorIdentityDto[]>('/api/visit-records/doctors');
    },

    async saveDoctor(specialistId: number, data: SaveDoctorIdentityRequest) {
      return fetchBackend<DoctorIdentityDto>(`/api/visit-records/doctors/${specialistId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },

    async serviceCodes() {
      return fetchBackend<ServiceCodeDto[]>('/api/visit-records/service-codes');
    },

    async saveServiceCode(serviceId: number, ncspCode: string) {
      return fetchBackend<ServiceCodeDto>(`/api/visit-records/service-codes/${serviceId}`, {
        method: 'PUT',
        body: JSON.stringify({ ncspCode }),
      });
    },
  },

  ehrConnection: {
    async get() {
      return fetchBackend<EhrConnectionDto>('/api/ehr-connection');
    },

    async save(userName: string, password: string) {
      return fetchBackend<EhrConnectionDto>('/api/ehr-connection', {
        method: 'PUT',
        body: JSON.stringify({ userName, password }),
      });
    },

    async classificationList() {
      return fetchBackend<EhrClassificationRow[]>('/api/ehr-connection/classifications');
    },

    async classification(classId: number) {
      return fetchBackend<EhrClassificationRow[]>(`/api/ehr-connection/classifications/${classId}`);
    },
  },

  push: {
    async getPublicKey() {
      return fetchBackend<string>('/api/push/public-key');
    },

    async subscribe(data: { endpoint: string; p256dh: string; auth: string }) {
      return fetchBackend<boolean>('/api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    async unsubscribe(endpoint: string) {
      return fetchBackend<boolean>('/api/push/unsubscribe', {
        method: 'POST',
        body: JSON.stringify({ endpoint }),
      });
    },
  },

  auth: {
    async login(username: string, password: string) {
      const url = `${API_URL}/api/auth/login`;
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...tenantHeaders() },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new BackendError(res.status, data.message || 'არასწორი მომხმარებელი ან პაროლი');
      }

      const body = await res.json();
      return body.data;
    },

    async logout() {
      const url = `${API_URL}/api/auth/logout`;
      await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: tenantHeaders(),
      });
    },

    async me() {
      const url = `${API_URL}/api/auth/me`;
      const res = await fetch(url, {
        credentials: 'include',
        headers: tenantHeaders(),
      });

      if (!res.ok) return null;

      const body = await res.json();
      return body.data;
    },
  },
};
