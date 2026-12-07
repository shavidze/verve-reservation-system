# TYPESCRIPT_STRICT

## TypeScript Strict Mode წესები

### აკრძალული პატერნები

```typescript
// არა - any
const data: any = response.data;

// სწორი
const data: Appointment = await response.json();

// არა - @ts-ignore
// @ts-ignore
someFunction();

// არა - double assertion
const client = data as any as Client;
```

### Interface vs Type

```typescript
// interface - object shapes, component props, Prisma-adjacent models
interface AppointmentFormData {
  clientId: string;
  serviceId: string;
  startTime: string;
  notes?: string;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

// type - unions, tuples, primitives
type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
type SmsReminderType = 'DAY_BEFORE' | 'HOURS_BEFORE';
type BookingStep = 'phone' | 'service' | 'datetime' | 'confirm';
```

### Props Interface

```typescript
interface CalendarViewProps {
  appointments: Appointment[];
  view: 'day' | 'week' | 'month';
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  onAppointmentClick: (id: string) => void;
  className?: string;
}
```

### Prisma Types

```typescript
// Prisma-ს გენერირებული ტიპები პირდაპირ
import type { Appointment, Client, Service } from '@prisma/client';

// Include-ით გაფართოებული ტიპები
import type { Prisma } from '@prisma/client';

type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: { client: true; service: true };
}>;
```

### Event Handlers

```typescript
const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
};

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  // ...
};
```

### Import Types

```typescript
// სწორი - type imports ცალკე
import type { Appointment, Client } from '@prisma/client';
import type { ReactNode } from 'react';
```

## როდის გამოვიყენო?

ყოველთვის, როცა TypeScript კოდს წერ.
