export const ADDRESS = 'ვახუშტის ქუჩა 10';
export const TIMEZONE = 'Asia/Tbilisi';
export const WORK_START_HOUR = 10;
export const WORK_END_HOUR = 20;
export const SLOT_INTERVAL_MINUTES = 30;

export const APPOINTMENT_STATUSES = {
  SCHEDULED: 'SCHEDULED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
} as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[keyof typeof APPOINTMENT_STATUSES];

export const SMS_TYPES = {
  DAY_BEFORE: 'DAY_BEFORE',
  HOURS_BEFORE: 'HOURS_BEFORE',
} as const;

export const SMS_STATUSES = {
  PENDING: 'PENDING',
  QUEUED: 'QUEUED',
  SENT: 'SENT',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const;
