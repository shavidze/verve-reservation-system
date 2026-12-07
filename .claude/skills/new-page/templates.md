# Page templates

Replace `feature` / `Feature` with the real names and types.

## List page

```tsx
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { Feature } from '~/lib/types';

export function FeaturePage() {
  const [data, setData] = useState<Feature[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.feature.list()
      .then(setData)
      .catch(() => toast.error(ka.common.error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-cream-200 rounded" />
          <div className="h-16 bg-cream-100 rounded-lg" />
          <div className="h-16 bg-cream-100 rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">
        {ka.feature.title}
      </h1>
      {data.length === 0 ? (
        <p className="py-8 text-center text-gray-500">{ka.feature.empty}</p>
      ) : (
        <ul className="space-y-2">{/* rows with stable keys */}</ul>
      )}
    </div>
  );
}
```

## Form page

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import { BackendError } from '~/lib/api-client';

export function NewFeaturePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await api.feature.create(form);
      toast.success(ka.common.success);
      navigate('/feature');
    } catch (err) {
      toast.error(err instanceof BackendError ? err.message : ka.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">{ka.feature.newTitle}</h1>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        <Input
          label={ka.feature.name}
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
          required
        />
        <Button type="submit" isLoading={submitting}>{ka.common.save}</Button>
      </form>
    </div>
  );
}
```

## Checklist

- [ ] Named export `<Name>Page`
- [ ] Route registered in `src/App.tsx`; nav entry added (gated by module/role if needed)
- [ ] Loading skeleton, empty state, error toast
- [ ] Georgian UI text from `ka.ts`; `term()` for industry nouns
- [ ] Data only via `api.*`
- [ ] Mobile-first; design tokens only
- [ ] Biome and tsc clean
