# Select

**File:** `~/components/ui/Select.tsx`
**Import:** `import { Select } from '~/components/ui/Select';`

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | — | Label text |
| `error` | `string` | — | Error message |
| `options` | `{ value: string; label: string }[]` | — | Dropdown options |
| `placeholder` | `string` | — | Disabled placeholder option |
| `...props` | `SelectHTMLAttributes` | — | Native select props |

## Usage

```tsx
<Select
  label={ka.appointment.service}
  value={form.serviceId}
  onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
  options={services.map(s => ({ value: String(s.id), label: s.name }))}
  placeholder={ka.common.select}
/>
```
