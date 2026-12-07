import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { fetchBackend } from '~/lib/api-client';
import type { ModuleKey, TenantInfo, TermKey } from '~/lib/tenant';
import { applyIndustryTerms } from '~/lib/terminology';

interface TenantContextValue {
  tenant: TenantInfo;
  hasModule: (module: ModuleKey) => boolean;
  term: (key: TermKey, fallback: string) => string;
}

const TENANT_CACHE_KEY = 'javshani.tenant';

const TenantContext = createContext<TenantContextValue | null>(null);

interface TenantProviderProps {
  children: ReactNode;
}

/**
 * იტვირთავს მიმდინარე ორგანიზაციას (/api/tenant): სახელს, ჩართულ მოდულებს და ტერმინოლოგიას.
 * სანამ არ ჩაიტვირთება, აპი არ ჩანს, რომ გამორთული მოდულები წამით არ გამოჩნდეს.
 */
export function TenantProvider({ children }: TenantProviderProps) {
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBackend<TenantInfo>('/api/tenant')
      .then((data) => {
        applyIndustryTerms(data.industry);
        setTenant(data);
        document.title = data.name;
        localStorage.setItem(TENANT_CACHE_KEY, JSON.stringify(data));
      })
      .catch(() => {
        // Offline: open the app with the last known tenant instead of an error screen.
        const cached = localStorage.getItem(TENANT_CACHE_KEY);
        if (cached) {
          const data = JSON.parse(cached) as TenantInfo;
          applyIndustryTerms(data.industry);
          setTenant(data);
          document.title = data.name;
          return;
        }
        setError('ორგანიზაცია ვერ მოიძებნა');
      });
  }, []);

  const hasModule = useCallback(
    (module: ModuleKey) => tenant?.modules.includes(module) ?? false,
    [tenant],
  );

  const term = useCallback(
    (key: TermKey, fallback: string) => tenant?.terminology[key] ?? fallback,
    [tenant],
  );

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">{error}</div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center text-primary-400">
        იტვირთება...
      </div>
    );
  }

  return (
    <TenantContext.Provider value={{ tenant, hasModule, term }}>{children}</TenantContext.Provider>
  );
}

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenant must be used inside TenantProvider');
  return ctx;
}

interface RequireModuleProps {
  module: ModuleKey;
  children: ReactNode;
}

/** გვერდი ჩანს მხოლოდ მაშინ, თუ ორგანიზაციას მოდული ჩართული აქვს. */
export function RequireModule({ module, children }: RequireModuleProps) {
  const { hasModule } = useTenant();
  if (!hasModule(module)) {
    return <div className="p-8 text-center text-gray-500">ეს ფუნქცია ჩართული არ არის</div>;
  }
  return <>{children}</>;
}
