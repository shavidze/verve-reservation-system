import {
  BarChart3,
  ClipboardList,
  CreditCard,
  FileHeart,
  LineChart,
  LogOut,
  type LucideIcon,
  PhoneCall,
  Syringe,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '~/components/auth/AuthProvider';
import { useTenant } from '~/components/tenant/TenantProvider';
import { ConfirmDialog } from '~/components/ui/ConfirmDialog';
import { ka } from '~/i18n/ka';
import { MODULES, type ModuleKey } from '~/lib/tenant';
import { cn } from '~/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  module?: ModuleKey;
}

export function MobileNav() {
  const { pathname } = useLocation();
  const { user, isSuperAdmin, logout } = useAuth();
  const { hasModule, term } = useTenant();
  const [showLogout, setShowLogout] = useState(false);

  if (pathname === '/login' || !user) return null;

  const allItems: NavItem[] = [
    { href: '/', label: ka.nav.appointments, icon: ClipboardList },
    { href: '/clients', label: term('clients', ka.nav.clients), icon: Users },
    { href: '/epilation-reminders', label: 'ზარები', icon: PhoneCall, module: MODULES.recall },
    { href: '/ehr', label: ka.nav.ehr, icon: FileHeart, module: MODULES.medicalRecord },
    ...(isSuperAdmin
      ? [
          { href: '/payments', label: ka.nav.payments, icon: CreditCard },
          { href: '/reports', label: ka.nav.reports, icon: BarChart3 },
          { href: '/analytics', label: ka.nav.analytics, icon: LineChart },
        ]
      : [{ href: '/services', label: term('services', ka.nav.services), icon: Syringe }]),
  ];
  const navItems = allItems.filter((item) => !item.module || hasModule(item.module));

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-cream-200 z-50 overflow-x-auto">
        <div className="flex min-w-max justify-around py-2">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/' || pathname.startsWith('/appointments')
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-2 py-1 text-xs transition-colors',
                  isActive ? 'text-primary-600' : 'text-gray-400',
                )}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setShowLogout(true)}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-xs text-gray-400 transition-colors"
          >
            <LogOut size={20} />
            <span>{ka.nav.logout}</span>
          </button>
        </div>
      </nav>

      <ConfirmDialog
        isOpen={showLogout}
        onClose={() => setShowLogout(false)}
        onConfirm={logout}
        title="გსურთ გასვლა?"
        description="დარწმუნებული ხართ, რომ სისტემიდან გასვლა გსურთ?"
        confirmLabel={ka.common.yes}
        cancelLabel={ka.common.no}
        variant="warning"
      />
    </>
  );
}
