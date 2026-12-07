# ConfirmDialog

**File:** `~/components/ui/ConfirmDialog.tsx`
**Import:** `import { ConfirmDialog } from '~/components/ui/ConfirmDialog';`

Confirmation dialog (Alert Dialog pattern) for destructive or irreversible actions.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isOpen` | `boolean` | — | Controls visibility |
| `onClose` | `() => void` | — | Called on dismiss |
| `onConfirm` | `() => void` | — | Called on confirm |
| `title` | `string` | `ka.common.areYouSure` | Dialog title |
| `description` | `string` | — | Explanatory text |
| `confirmLabel` | `string` | `ka.common.confirm` | Confirm button text |
| `cancelLabel` | `string` | `ka.common.cancel` | Cancel button text |
| `variant` | `'danger' \| 'warning'` | `'danger'` | Visual severity |
| `isLoading` | `boolean` | `false` | Loading state on confirm button |

## Behavior

- Non-draggable (unlike Modal) — always centered
- Smaller max-width (`max-w-sm`) than Modal
- Icon: `AlertTriangle` in colored circle
- Text-centered layout

## Usage

```tsx
const [confirmAction, setConfirmAction] = useState<string | null>(null);

// Trigger
<Button variant="danger" onClick={() => setConfirmAction('cancel')}>
  {ka.appointment.cancel}
</Button>

// Dialog
<ConfirmDialog
  isOpen={confirmAction === 'cancel'}
  onClose={() => setConfirmAction(null)}
  onConfirm={() => handleCancel()}
  title={ka.confirmDialog.cancelAppointment}
  description={ka.confirmDialog.cancelAppointmentDesc}
  confirmLabel={ka.appointment.cancel}
  variant="danger"
  isLoading={loading}
/>
```

## When to Use

- Cancelling appointments
- Marking no-show
- Deleting records
- Any action that cannot be easily undone
