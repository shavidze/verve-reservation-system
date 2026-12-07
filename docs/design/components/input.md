# Input

**File:** `~/components/ui/Input.tsx`
**Import:** `import { Input } from '~/components/ui/Input';`

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | — | Label text above input |
| `error` | `string` | — | Error message below input |
| `...props` | `InputHTMLAttributes` | — | Native input props |

## Usage

```tsx
<Input
  label={ka.client.firstName}
  value={form.firstName}
  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
  required
/>

// Number input
<Input
  label={`${ka.service.duration} (${ka.service.minutes})`}
  type="number"
  value={form.duration}
  onChange={(e) => setForm({ ...form, duration: e.target.value })}
/>

// With error
<Input
  label={ka.client.phone}
  value={phone}
  error="არასწორი ნომერი"
/>
```

## Styling
- Cream border (`border-cream-300`), primary focus ring
- Error state: red border and red focus ring
- Disabled: cream background, not-allowed cursor
