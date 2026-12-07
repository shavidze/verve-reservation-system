# New Page

ახალი გვერდის შესაქმნელად გამოიყენე ეს primitives:

## გამოსაყენებელი Primitives

1. `primitives/REACT_ROUTER.md` - Route patterns, navigation
2. `primitives/COMPONENT_PATTERNS.md` - Component structure
3. `primitives/TAILWIND_FIRST.md` - Styling rules
4. `primitives/TYPESCRIPT_STRICT.md` - TypeScript types
5. `primitives/DIRECT_API.md` - API service calls
6. `primitives/IMPORT_CONVENTIONS.md` - Import ordering

## შესაქმნელი ფაილები

### 1. Page Component
```
src/pages/FeaturePage.tsx
```
- Named export
- Data fetching via `api.*` service

### 2. Route Registration
```
src/App.tsx — Route დამატება
```

### 3. Sub-Components (if needed)
```
src/components/[feature]/[Component].tsx
```
- Named exports
- Props interface

## Page Template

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

## Checklist

- [ ] Named export
- [ ] Route registered in App.tsx
- [ ] Mobile-first responsive
- [ ] Georgian UI text
- [ ] Loading state
- [ ] Error handling
- [ ] Path alias imports (~/)
