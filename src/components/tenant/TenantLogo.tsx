import { cn } from '~/lib/utils';
import { useTenant } from './TenantProvider';

interface TenantLogoProps {
  className?: string;
}

/** The current tenant's logo (branding.logoUrl), or its name as a wordmark when no logo is set. */
export function TenantLogo({ className }: TenantLogoProps) {
  const { tenant } = useTenant();
  const logoUrl = tenant.branding.logoUrl;

  if (logoUrl) {
    return <img src={logoUrl} alt={tenant.name} className={cn('h-12 w-auto mx-auto', className)} />;
  }

  return <p className={cn('text-2xl font-bold text-primary-700', className)}>{tenant.name}</p>;
}
