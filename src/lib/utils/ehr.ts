import { ka } from '~/i18n/ka';
import { BackendError, type VisitRecordDetailDto } from '~/lib/api-client';
import { formatDateTimeGe } from '~/lib/utils/date';

export const EHR_PORTAL_URL = 'https://ehr.moh.gov.ge/';

/** "1990-05-04" -> "04.05.1990" */
export function toBirthDateInput(iso: string | null): string {
  return iso ? iso.split('-').reverse().join('.') : '';
}

/** "04.05.1990" -> "1990-05-04", or null when it is not a real calendar date. */
export function fromBirthDateInput(value: string): string | null {
  const match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** "99,50" -> 99.5, empty -> null. Throws with a Georgian message when it is not an amount. */
export function parsePrice(value: string): number | null {
  const text = value.trim().replace(',', '.');
  if (!text) return null;
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) throw new Error(ka.ehr.priceInvalid);
  return Number(text);
}

/** Plain text of a visit record, for pasting into the ministry portal. */
export function visitRecordToText(record: VisitRecordDetailDto): string {
  return [
    `პაციენტი: ${record.clientName}`,
    `პირადი ნომერი: ${record.patient.personalNumber ?? ''}`,
    `დაბადების თარიღი: ${toBirthDateInput(record.patient.birthDate)}`,
    `ვიზიტი: ${formatDateTimeGe(record.visitStart)}`,
    `ექიმი: ${record.specialistName ?? ''}`,
    `ძირითადი დიაგნოზი: ${record.primaryDiagnosis ?? ''}`,
    ...(record.secondaryDiagnoses.length > 0
      ? [`თანმხლები დიაგნოზები: ${record.secondaryDiagnoses.join(', ')}`]
      : []),
    ...record.procedures.map(
      (p) =>
        `პროცედურა: ${p.ncspCode ?? ''} ${p.name}${typeof p.price === 'number' ? `, ${p.price} ₾` : ''}`,
    ),
    ...(record.notes ? [`შენიშვნა: ${record.notes}`] : []),
  ].join('\n');
}

/** All field errors of a failed request, not only the first one. */
export function errorText(err: unknown): string {
  if (err instanceof BackendError && err.errors) return Object.values(err.errors).join('. ');
  return err instanceof Error ? err.message : ka.common.error;
}
