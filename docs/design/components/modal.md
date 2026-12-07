# Modal

**File:** `~/components/ui/Modal.tsx`
**Import:** `import { Modal } from '~/components/ui/Modal';`

Draggable dialog built on native `<dialog>` element with `showModal()`.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isOpen` | `boolean` | — | Controls visibility |
| `onClose` | `() => void` | — | Called on close (X button, Escape, backdrop) |
| `title` | `string` | — | Title in drag handle bar |
| `children` | `ReactNode` | — | Modal content |
| `className` | `string` | — | Additional dialog classes |

## Behavior

- **Centering:** `m-auto` on the `<dialog>` element for viewport centering
- **Draggable:** Title bar area supports pointer drag (grip icon + title)
- **Backdrop:** Semi-transparent black (`backdrop:bg-black/50`)
- **Close:** X button, `Escape` key, or backdrop click (native dialog behavior)
- **Reset:** Position resets to center when reopened

## Usage

```tsx
const [showModal, setShowModal] = useState(false);

<Modal
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  title="Modal Title"
>
  <form onSubmit={handleSubmit} className="space-y-4">
    {/* Form fields */}
    <div className="flex gap-2 pt-2">
      <Button variant="outline" onClick={() => setShowModal(false)} className="flex-1">
        {ka.common.cancel}
      </Button>
      <Button type="submit" isLoading={submitting} className="flex-1">
        {ka.common.save}
      </Button>
    </div>
  </form>
</Modal>
```

## Edit Flow Pattern

Standard pattern used in Services and Clients pages:

```tsx
const [showModal, setShowModal] = useState(false);
const [editing, setEditing] = useState<Item | null>(null);
const [form, setForm] = useState({ name: '' });

const openEdit = (item: Item) => {
  setEditing(item);
  setForm({ name: item.name });
  setShowModal(true);
};

const openNew = () => {
  setEditing(null);
  setForm({ name: '' });
  setShowModal(true);
};
```
