/**
 * მიმდინარე ორგანიზაციის (tenant) განსაზღვრა.
 * 1) VITE_TENANT (ლოკალური დეველოპმენტი), 2) ქვედომენი: sense.javshani.ge → "sense".
 * ბექენდს ყოველ მოთხოვნაზე ეგზავნება X-Tenant header-ით.
 */
const IGNORED_SUBDOMAINS = new Set(['www', 'app']);

export function getTenantSlug(): string | null {
  const fromEnv = import.meta.env.VITE_TENANT as string | undefined;
  if (fromEnv) return fromEnv;

  const host = window.location.hostname;
  const parts = host.split('.');
  if (parts.length < 2) return null;
  const first = parts[0].toLowerCase();
  return IGNORED_SUBDOMAINS.has(first) ? null : first;
}

export function tenantHeaders(): Record<string, string> {
  const slug = getTenantSlug();
  return slug ? { 'X-Tenant': slug } : {};
}

export const MODULES = {
  products: 'products',
  recall: 'recall',
  discounts: 'discounts',
  reviews: 'reviews',
  commission: 'commission',
  treatmentPlans: 'treatment-plans',
  odontogram: 'odontogram',
  medicalRecord: 'medical-record',
  files: 'files',
  consents: 'consents',
  labOrders: 'lab-orders',
  onlineBooking: 'online-booking',
  waitlist: 'waitlist',
} as const;

export type ModuleKey = (typeof MODULES)[keyof typeof MODULES];

export type TermKey =
  | 'client'
  | 'clients'
  | 'specialist'
  | 'specialists'
  | 'service'
  | 'services'
  | 'resource'
  | 'resources';

export interface TenantBranding {
  primaryColor: string | null;
  logoUrl: string | null;
  address: string | null;
  phone: string | null;
  smsSender: string | null;
  publicUrl: string | null;
}

export interface TenantInfo {
  slug: string;
  name: string;
  industry: string;
  modules: string[];
  terminology: Partial<Record<TermKey, string>>;
  branding: TenantBranding;
}
