/**
 * Formats Georgian phone number to display format: 5XX XXX XXX
 */
export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('995') ? digits.slice(3) : digits;

  if (local.length === 9) {
    return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return phone;
}

/**
 * Formats to E.164 for Twilio: +995XXXXXXXXX
 */
export function formatPhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');

  if (digits.startsWith('995') && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.length === 9 && digits.startsWith('5')) {
    return `+995${digits}`;
  }
  return `+995${digits}`;
}

/**
 * Validates Georgian mobile number (starts with 5, 9 digits)
 */
export function isValidGeorgianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('995') ? digits.slice(3) : digits;
  return local.length === 9 && local.startsWith('5');
}
