# Sidebar

**File:** `~/components/layout/Sidebar.tsx`

## Behavior

- Visible `md:` and above (`hidden md:flex md:w-60 lg:w-64`)
- Active state: `bg-primary-50 text-primary-700`
- Inactive: `text-gray-600 hover:bg-cream-100`

## Navigation Items

| Route | Label | Icon |
|-------|-------|------|
| `/` | კალენდარი | `Calendar` |
| `/appointments` | ჯავშნები | `ClipboardList` |
| `/clients` | კლიენტები | `Users` |
| `/services` | სერვისები | `Syrenge` |
| `/products` | პროდუქცია | `Package` |
| `/payments` | გადახდები | `CreditCard` |
| `/reports` | რეპორტები | `BarChart3` |
| `/settings` | პარამეტრები | `Settings` |

## Active Detection

```typescript
const isActive = item.href === '/'
  ? pathname === '/'
  : pathname.startsWith(item.href);
```

Exact match for home (`/`), prefix match for all others.
