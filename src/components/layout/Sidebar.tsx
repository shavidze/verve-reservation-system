import {
  BarChart3,
  ClipboardList,
  CreditCard,
  FileHeart,
  LineChart,
  List,
  LogOut,
  type LucideIcon,
  Package,
  PhoneCall,
  Settings,
  Star,
  Syringe,
  Tag,
  UserCog,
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

export function Sidebar() {
  const { pathname } = useLocation();
  const { user, isSuperAdmin, logout } = useAuth();
  const { tenant, hasModule, term } = useTenant();
  const [showLogout, setShowLogout] = useState(false);

  if (pathname === '/login' || !user) return null;

  const allItems: NavItem[] = [
    { href: '/', label: ka.nav.appointments, icon: ClipboardList },
    { href: '/appointments/list', label: 'ჯავშნების სია', icon: List },
    { href: '/clients', label: term('clients', ka.nav.clients), icon: Users },
    { href: '/services', label: term('services', ka.nav.services), icon: Syringe },
    {
      href: '/epilation-reminders',
      label: ka.nav.epilationReminders,
      icon: PhoneCall,
      module: MODULES.recall,
    },
    { href: '/ehr', label: ka.ehr.title, icon: FileHeart, module: MODULES.medicalRecord },
    ...(isSuperAdmin
      ? [
          { href: '/specialists', label: term('specialists', ka.nav.specialists), icon: UserCog },
          { href: '/products', label: ka.nav.products, icon: Package, module: MODULES.products },
          { href: '/payments', label: ka.nav.payments, icon: CreditCard },
          { href: '/reports', label: ka.nav.reports, icon: BarChart3 },
          { href: '/analytics', label: ka.nav.analytics, icon: LineChart },
          { href: '/reviews', label: 'შეფასებები', icon: Star, module: MODULES.reviews },
          { href: '/discounts', label: ka.discount.title, icon: Tag, module: MODULES.discounts },
          { href: '/settings', label: ka.nav.settings, icon: Settings },
        ]
      : []),
  ];
  const navItems = allItems.filter((item) => !item.module || hasModule(item.module));

  return (
    <aside className="hidden md:flex md:w-60 lg:w-64 flex-col bg-white border-r border-cream-200 sticky top-0 h-screen overflow-y-auto">
      <div className="p-6">
        <h1 className="text-xl font-bold text-primary-700">{tenant.name}</h1>
        <p className="text-xs text-primary-400 mt-0.5">{ka.app.subtitle}</p>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/' ||
                (pathname.startsWith('/appointments') && !pathname.startsWith('/appointments/list'))
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-cream-100 hover:text-gray-900',
              )}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-4 border-t border-cream-100 pt-3 mt-2">
        <div className="px-3 py-2 text-xs text-gray-400 truncate">
          {user.displayName}
          <span className="ml-1 text-[10px] font-medium uppercase text-primary-400">
            {user.role === 'SUPERADMIN' ? 'სუპერ' : 'ადმინი'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowLogout(true)}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut size={20} />
          {ka.nav.logout}
        </button>
      </div>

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
    </aside>
  );
}
