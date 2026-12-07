import { Wifi, WifiOff } from 'lucide-react';
import { useTenant } from '~/components/tenant/TenantProvider';
import { useOnlineStatus } from '~/lib/hooks/useOnlineStatus';
import { MODULES } from '~/lib/tenant';
import { cn } from '~/lib/utils';
import { NotificationBell } from './NotificationBell';

export function Header() {
  const isOnline = useOnlineStatus();
  const { tenant, hasModule } = useTenant();

  return (
    <header className="h-14 bg-white border-b border-cream-200 flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
      <div className="md:hidden">
        <h1 className="text-lg font-bold text-primary-700">{tenant.name}</h1>
      </div>

      <div className="hidden md:block" />

      <div className="flex items-center gap-3">
        {hasModule(MODULES.recall) && <NotificationBell />}
        <div
          className={cn(
            'flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium',
            isOnline ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700',
          )}
        >
          {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
          {isOnline ? 'ონლაინ' : 'ოფლაინ'}
        </div>
      </div>
    </header>
  );
}
