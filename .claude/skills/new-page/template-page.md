```tsx
import { useEffect, useState } from 'react';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';

export function FeaturePage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.feature.list()
      .then(setData)
      .catch(() => {})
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
        სათაური
      </h1>
      {/* content */}
    </div>
  );
}
```

## Template (Form Page)

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';

export function NewFeaturePage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await api.feature.create(formData);
      toast.success(ka.common.success);
      navigate('/feature');
    } catch {
      toast.error(ka.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">სათაური</h1>
      <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
        {/* form fields */}
        <Button type="submit" isLoading={submitting}>{ka.common.save}</Button>
      </form>
    </div>
  );
}
```

## Checklist

- [ ] Named export
- [ ] Route registered in App.tsx
- [ ] Mobile-first responsive
- [ ] Georgian UI text
- [ ] Loading state
- [ ] Error handling
- [ ] Path alias imports (~/)
