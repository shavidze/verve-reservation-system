# Textarea

**File:** `~/components/ui/Textarea.tsx`
**Import:** `import { Textarea } from '~/components/ui/Textarea';`

Same API as Input but renders `<textarea>`. Default `rows={3}`.

## Usage

```tsx
<Textarea
  label={ka.client.notes}
  value={form.notes}
  onChange={(e) => setForm({ ...form, notes: e.target.value })}
/>
```
