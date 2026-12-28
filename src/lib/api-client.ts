import { tenantHeaders } from '~/lib/tenant';

const API_URL = import.meta.env.VITE_API_URL || '';

// --- Backend response types ---

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string>;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface BackendClientDto {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  createdAt: string;
}

export interface BackendClientDetailDto {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  appointmentCount: number;
}

export interface BackendServiceDto {
  id: number;
  name: string;
  duration: number;
  price: number;
  description: string | null;
  gender: string | null;
  isActive: boolean;
  sortOrder: number;
  specialistIds: number[];
}

export interface BackendAppointmentDto {
  id: number;
  clientId: number;
  clientName: string;
  serviceId: number;
  serviceName: string;
  specialistId: number | null;
  specialistName: string | null;
  specialistColor: string | null;
  startTime: string;
  endTime: string;
  isEndTimeAuto: boolean;
  status: string;
  notes: string | null;
  paymentMethod: string | null;
  paymentAmount: number | null;
  paidAt: string | null;
  createdAt: string;
  totalPrice: number;
  discountAmount: number | null;
  commissionRate: number | null;
  specialistShareGross: number | null;
  specialistShareNet: number | null;
}

export interface BackendAppointmentDetailDto {
  id: number;
  clientId: number;
  clientFirstName: string;
  clientLastName: string;
  clientPhone: string;
  serviceId: number;
  serviceName: string;
  serviceDuration: number;
  servicePrice: number;
  specialistId: number | null;
  specialistName: string | null;
  specialistColor: string | null;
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
  discountAmount: number | null;
  discountCode: string | null;
  discountSource: 'Code' | 'Manual' | null;
  discountType: 'Percentage' | 'Fixed' | null;
  discountValue: number | null;
  discountReason: string | null;
  reminders: BackendSmsReminderDto[] | null;
  services: BackendAppointmentServiceDto[] | null;
}

export interface BackendAppointmentServiceDto {
  id: number;
  serviceId: number;
  serviceName: string;
  serviceDescription?: string | null;
  price: number;
  duration: number;
  sortOrder: number;
  products: BackendAppointmentServiceProductDto[] | null;
}

export interface BackendAppointmentServiceProductDto {
  id: number;
  productId: number;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
}

export interface BackendSmsReminderDto {
  id: number;
  type: string;
  scheduledAt: string;
  status: string;
  sentAt: string | null;
}

export interface BackendSettingDto {
  key: string;
  value: string;
  updatedAt: string | null;
}

export interface BackendSmsQueueStatusDto {
  pendingCount: number;
  queuedCount: number;
  sentToday: number;
  failedToday: number;
}

export interface BackendSpecialistDto {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  name: string;
  specialty: string | null;
  color: string;
  isActive: boolean;
  sortOrder: number;
  commissionRate: number;
  workingDates: string[];
  createdAt: string;
}

export interface BackendSpecialistDetailDto extends BackendSpecialistDto {
  updatedAt: string | null;
  services: Array<{
    id: number;
    name: string;
    duration: number;
    price: number;
    description: string | null;
    isActive: boolean;
    sortOrder: number;
  }>;
}

export interface BackendProductDto {
  id: number;
  name: string;
  brand: string | null;
  price: number;
  stockQuantity: number;
  lowStockThreshold: number;
  unit: string;
  isActive: boolean;
  sortOrder: number;
  isLowStock: boolean;
  serviceIds: number[];
  createdAt: string;
  updatedAt: string | null;
}

export interface BackendPublicReviewDto {
  clinicName: string;
  clientFirstName: string;
  serviceName: string;
  specialistName: string;
  appointmentDate: string;
  alreadySubmitted: boolean;
  rating: number | null;
  comment: string | null;
}

export interface BackendAdminReviewDto {
  id: number;
  appointmentId: number;
  clientName: string;
  serviceName: string;
  rating: number;
  comment: string | null;
  submittedAt: string;
}

// --- Status helpers ---

const STATUS_MAP: Record<string, string> = {
  Scheduled: 'SCHEDULED',
  Completed: 'COMPLETED',
  Cancelled: 'CANCELLED',
  NoShow: 'NO_SHOW',
  SCHEDULED: 'SCHEDULED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
};

const REVERSE_STATUS_MAP: Record<string, string> = {
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'NoShow',
};

export function normalizeStatus(status: string): string {
  return STATUS_MAP[status] || status;
}

export function normalizeGender(gender: string | null | undefined): 'unisex' | 'female' | 'male' {
  if (!gender) return 'unisex';
  const lower = gender.toLowerCase();
  if (lower === 'female' || lower === 'male') return lower;
  return 'unisex';
}

export function toPascalStatus(status: string): string {
  return REVERSE_STATUS_MAP[status] || status;
}

// --- HTTP client ---

// --- Visit records (EHR) ---

export type VisitRecordState = 'Pending' | 'Submitted' | 'Exempt';

export type VisitRecordField =
  | 'personalNumber'
  | 'birthDate'
  | 'specialist'
  | 'primaryDiagnosis'
  | 'procedures';

export interface VisitProcedureDto {
  name: string;
  ncspCode: string | null;
  price: number | null;
}

export interface PatientIdentityDto {
  personalNumber: string | null;
  birthDate: string | null;
  hasNoPersonalNumber: boolean;
}

export interface VisitRecordListItemDto {
  appointmentId: number;
  clientId: number;
  clientName: string;
  specialistName: string | null;
  visitEnd: string;
  procedures: string[];
  state: VisitRecordState;
  deadline: string;
  daysLeft: number;
  submittedAt: string | null;
  missing: VisitRecordField[];
}

export interface VisitRecordDetailDto {
  appointmentId: number;
  clientId: number;
  clientName: string;
  specialistName: string | null;
  visitStart: string;
  visitEnd: string;
  patient: PatientIdentityDto;
  primaryDiagnosis: string | null;
  secondaryDiagnoses: string[];
  notes: string | null;
  procedures: VisitProcedureDto[];
  state: VisitRecordState;
  deadline: string;
  daysLeft: number;
  exemptReason: string | null;
  externalNumber: string | null;
  submittedAt: string | null;
  updatedByName: string | null;
  missing: VisitRecordField[];
}

export interface VisitRecordSummaryDto {
  pending: number;
  overdue: number;
  dueSoon: number;
}

export interface SaveVisitRecordRequest {
  primaryDiagnosis: string | null;
  secondaryDiagnoses: string[];
  notes: string | null;
  procedures: VisitProcedureDto[];
}

export type VisitRecordAction =
  | 'Viewed'
  | 'Saved'
  | 'Submitted'
  | 'Exempted'
  | 'Reopened'
  | 'PatientViewed'
  | 'PatientSaved'
  | 'Deleted'
  | 'PatientDeleted'
  | 'DoctorsViewed'
  | 'DoctorSaved';

export interface VisitRecordAccessLogDto {
  id: number;
  createdAt: string;
  action: VisitRecordAction;
  userName: string;
  appointmentId: number | null;
  visitStart: string | null;
  clientId: number | null;
  clientName: string | null;
  specialistId: number | null;
  specialistName: string | null;
}

export interface EhrConnectionDto {
  userName: string | null;
  hasPassword: boolean;
  updatedAt: string | null;
  updatedByName: string | null;
}

/** One classifier row exactly as the EHR service names its fields. */
export type EhrClassificationRow = Record<string, string>;

export interface DoctorIdentityDto {
  specialistId: number;
  name: string;
  isActive: boolean;
  personalNumber: string | null;
  birthDate: string | null;
}

export interface SaveDoctorIdentityRequest {
  personalNumber: string | null;
  birthDate: string | null;
}

export interface ServiceCodeDto {
  serviceId: number;
  name: string;
  ncspCode: string | null;
}

export class BackendError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors?: Record<string, string>,
  ) {
    super(message);
  }
}

export async function fetchBackend<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_URL}${path}`;

  const res = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...tenantHeaders(),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let message = 'შეცდომა მოხდა';
    let errors: Record<string, string> | undefined;
    try {
      const body = (await res.json()) as ApiResponse<unknown>;
      if (body.errors) errors = body.errors;
      // Prefer specific field errors (the actionable text) over generic "ვალიდაციის შეცდომა"
      const firstError = errors ? Object.values(errors)[0] : undefined;
      if (firstError) message = firstError;
      else if (body.message) message = body.message;
    } catch {
      // ignore parse errors
    }
    throw new BackendError(res.status, message, errors);
  }

  const body = (await res.json()) as ApiResponse<T>;
  if (!body.success) {
    const firstError = body.errors ? Object.values(body.errors)[0] : undefined;
    throw new BackendError(400, firstError || body.message || 'შეცდომა მოხდა', body.errors);
  }

  return body.data;
}

export async function fetchBackendPaged<T>(path: string): Promise<T[]> {
  const paged = await fetchBackend<PagedResult<T>>(path);
  return paged.items;
}

export { API_URL };
