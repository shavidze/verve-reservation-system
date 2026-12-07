# REACT_ROUTER

## Routing არქიტექტურა

Vite SPA — ყველა routing client-side-ზეა React Router 7-ით.

---

## Route სტრუქტურა

```
src/App.tsx — BrowserRouter + Routes
  /login          → LoginPage
  /               → ProtectedLayout (auth guard)
    index          → HomePage (CalendarView)
    /appointments  → AppointmentsPage
    /appointments/new → NewAppointmentPage
    /appointments/:id → AppointmentDetailPage
    /clients       → ClientsPage
    /clients/:id   → ClientDetailPage
    /services      → ServicesPage
    /products      → ProductsPage
    /payments      → PaymentsPage
    /reports       → ReportsPage
    /settings      → SettingsPage
```

---

## გვერდის შექმნა

```
src/pages/FeaturePage.tsx
```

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
      <h1 className="text-2xl font-bold text-gray-900">სათაური</h1>
      {/* content */}
    </div>
  );
}
```

### წესები:
- **Named export** (არა default)
- **არ სჭირდება** `'use client'` — Vite SPA-ში ყველაფერი client-side-ია
- **api service** გამოყენება data fetching-ისთვის

---

## ნავიგაციის Hooks

```tsx
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';

// Link — ნავიგაციის ბმული
<Link to="/appointments/new">ახალი ჯავშანი</Link>
<Link to={`/appointments/${id}`}>დეტალები</Link>

// useNavigate — პროგრამული ნავიგაცია
const navigate = useNavigate();
navigate('/appointments');
navigate(-1); // back

// useParams — URL პარამეტრები
const { id } = useParams<{ id: string }>();

// useSearchParams — query string
const [searchParams] = useSearchParams();
const date = searchParams.get('date');

// useLocation — მიმდინარე pathname
const { pathname } = useLocation();
const isActive = pathname.startsWith('/appointments');
```

---

## Auth Guard: ProtectedLayout

```tsx
// src/components/layout/ProtectedLayout.tsx
// ამოწმებს auth-ს, redirect /login-ზე თუ არ არის ავტორიზებული
// Layout-ში: Sidebar + Header + MobileNav + <Outlet />
```

---

## არასწორი მაგალითი

```tsx
// არა — Next.js imports
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';

// სწორი — React Router
import { Link, useNavigate, useLocation } from 'react-router-dom';

// არა — href prop
<Link href="/clients">კლიენტები</Link>

// სწორი — to prop
<Link to="/clients">კლიენტები</Link>
```

## როდის გამოვიყენო?

როცა ახალ გვერდს ქმნი, ნავიგაციას წერ, ან URL პარამეტრებთან მუშაობ.
