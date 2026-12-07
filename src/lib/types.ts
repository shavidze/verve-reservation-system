export interface Client {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export type Gender = 'unisex' | 'female' | 'male';

export interface Service {
  id: number;
  name: string;
  duration: number;
  price: number;
  description: string | null;
  gender: Gender;
  isActive: boolean;
  sortOrder: number;
  specialistIds: number[];
  createdAt: string;
  updatedAt: string | null;
}

export interface Specialist {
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
}

export interface Product {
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
}

export interface Appointment {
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
  /** Gross price before any discount. */
  totalPrice: number;
  /** Discount applied to this appointment; null when no discount. */
  discountAmount: number | null;
}

export interface AppointmentServiceItem {
  id: number;
  serviceId: number;
  serviceName: string;
  serviceDescription?: string | null;
  price: number;
  duration: number;
  products: AppointmentProductItem[];
}

export interface AppointmentProductItem {
  id: number;
  productId: number;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
}

export interface SmsReminder {
  id: number;
  appointmentId: number;
  phone: string;
  message: string;
  type: string;
  scheduledAt: string;
  status: string;
  sentAt: string | null;
  twilioSid: string | null;
  errorMessage: string | null;
  retryCount: number;
  maxRetries: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface AppointmentHistoryEntry {
  id: number;
  appointmentId: number;
  batchId: string;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  changedByUserId: number;
  changedByName: string;
  changedAt: string;
}

export interface AppointmentHistoryGroup {
  batchId: string;
  changedByName: string;
  changedAt: string;
  changes: {
    fieldName: string;
    oldValue: string | null;
    newValue: string | null;
  }[];
}

export interface Setting {
  key: string;
  value: string;
  updatedAt: string | null;
}

export interface DiscountCode {
  id: number;
  code: string;
  type: 'Percentage' | 'Fixed';
  value: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ValidateDiscountResponse {
  code: string;
  type: 'Percentage' | 'Fixed';
  value: number;
  discountAmount: number;
  finalPrice: number;
}

export type DiscountMode = 'none' | 'code' | 'manual';

export interface ManualDiscount {
  type: 'Percentage' | 'Fixed';
  value: number;
  reason: string | null;
}

export interface DiscountReasonBreakdown {
  reason: string | null;
  count: number;
  totalAmount: number;
}

export interface DiscountReport {
  totalDiscountAmount: number;
  totalDiscountCount: number;
  codeBasedAmount: number;
  codeBasedCount: number;
  manualAmount: number;
  manualCount: number;
  byReason: DiscountReasonBreakdown[];
}
