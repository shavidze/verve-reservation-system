import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { ServiceCodeDto } from '~/lib/api-client';

export function ServiceCodesEditor() {
  const [services, setServices] = useState<ServiceCodeDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.visitRecords
      .serviceCodes()
      .then(setServices)
      .catch((err) => toast.error(err instanceof Error ? err.message : ka.common.error))
      .finally(() => setLoading(false));
  }, []);

  const save = async (service: ServiceCodeDto, input: HTMLInputElement) => {
    const code = input.value.trim().toUpperCase();
    if (code === (service.ncspCode ?? '')) return;
    try {
      const saved = await api.visitRecords.saveServiceCode(service.serviceId, code);
      input.value = saved.ncspCode ?? '';
      setServices((prev) => prev.map((s) => (s.serviceId === saved.serviceId ? saved : s)));
      toast.success(ka.ehr.saved);
    } catch (err) {
      input.value = service.ncspCode ?? '';
      toast.error(err instanceof Error ? err.message : ka.common.error);
    }
  };

  if (loading) return <div className="h-40 rounded-xl bg-cream-100 animate-pulse" />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500">{ka.ehr.codesHint}</p>
      <ul className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
        {services.map((service) => (
          <li key={service.serviceId} className="flex items-center justify-between gap-3 p-4">
            <span className="min-w-0 text-sm text-gray-900">{service.name}</span>
            <div className="w-36 shrink-0">
              <Input
                id={`ncsp-${service.serviceId}`}
                aria-label={`${ka.ehr.ncspCode}: ${service.name}`}
                defaultValue={service.ncspCode ?? ''}
                placeholder={ka.ehr.ncspCode}
                maxLength={20}
                autoComplete="off"
                className="uppercase placeholder:normal-case"
                onBlur={(e) => save(service, e.currentTarget)}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
