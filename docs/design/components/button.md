# Button

**File:** `~/components/ui/Button.tsx`
**Import:** `import { Button } from '~/components/ui/Button';`

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'danger'` | `'primary'` | Visual style |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size preset |
| `isLoading` | `boolean` | `false` | Shows spinner, disables button |
| `children` | `ReactNode` | — | Button content |
| `...props` | `ButtonHTMLAttributes` | — | Native button props |

## Variants

| Variant | Appearance | Usage |
|---------|-----------|-------|
| `primary` | Brown bg, white text | Main actions (Save, Confirm, Next) |
| `secondary` | Cream bg, brown text | Secondary actions |
| `outline` | Brown border, brown text | Cancel, Back buttons |
| `ghost` | No border, brown text on hover | Tertiary actions (Today button) |
| `danger` | Red bg, white text | Destructive actions (Cancel appointment) |

## Usage

```tsx
// Primary action
<Button onClick={handleSave}>
  {ka.common.save}
</Button>

// With icon
<Button onClick={openNew}>
  <Plus size={16} />
  {ka.common.add}
</Button>

// Loading state
<Button type="submit" isLoading={submitting}>
  {ka.common.save}
</Button>

// Outline cancel
<Button variant="outline" onClick={onCancel}>
  {ka.common.cancel}
</Button>

// Button pair (common pattern)
<div className="flex gap-2 pt-2">
  <Button variant="outline" onClick={onCancel} className="flex-1">
    {ka.common.cancel}
  </Button>
  <Button type="submit" isLoading={submitting} className="flex-1">
    {ka.common.save}
  </Button>
</div>
```

## Notes
- Default `type` is `"button"` (not `"submit"`) — set `type="submit"` explicitly in forms
- `isLoading` automatically disables the button and shows `Loader2` spinner
