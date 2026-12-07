# StatusBadge

**File:** `~/components/ui/Badge.tsx`
**Import:** `import { StatusBadge } from '~/components/ui/Badge';`

## Props

| Prop | Type | Description |
|------|------|-------------|
| `status` | `string` | One of: `SCHEDULED`, `COMPLETED`, `CANCELLED`, `NO_SHOW` |
| `className` | `string` | Additional classes |

## Rendering

Pill-shaped badge with status-specific colors. Label auto-translated via `ka.status`.

```tsx
<StatusBadge status={appointment.status} />
// Renders: <span class="bg-blue-100 text-blue-700 ...">დაგეგმილი</span>
```

## Status Colors

| Status | Background | Text |
|--------|-----------|------|
| `SCHEDULED` | `bg-blue-100` | `text-blue-700` |
| `COMPLETED` | `bg-green-100` | `text-green-700` |
| `CANCELLED` | `bg-gray-100` | `text-gray-600` |
| `NO_SHOW` | `bg-red-100` | `text-red-700` |
