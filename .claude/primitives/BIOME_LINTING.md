# BIOME_LINTING

## Biome Linter/Formatter წესები

### ძირითადი წესები

| წესი | მნიშვნელობა |
|------|-------------|
| **Indentation** | 2 spaces |
| **Quotes** | Single quotes `'` |
| **Semicolons** | ყოველთვის `;` |
| **Line width** | Max 100 სიმბოლო |

### სწორი მაგალითი

```tsx
import { useState } from 'react';
import { Button } from '~/components/ui/Button';
import type { Appointment } from '@prisma/client';

export function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg p-4 bg-cream-50">
      <h3>{appointment.notes}</h3>
      <Button onClick={() => setExpanded(!expanded)}>
        {expanded ? 'დამალვა' : 'ვრცლად'}
      </Button>
    </div>
  );
}
```

### არასწორი მაგალითი

```tsx
// არა - double quotes
import { useState } from "react"

// არა - no semicolons
const x = 5

// არა - 4 spaces
    const y = 10;

// არა - unused imports
import { useState, useEffect, useCallback } from 'react';

// არა - explicit any
const handleError = (error: any) => { };
```

### ბრძანებები

```bash
npx biome check src/        # შემოწმება
npx biome check --write src/ # ავტო-fix
npx biome format --write src/ # მხოლოდ format
```

## როდის გამოვიყენო?

ყოველთვის, როცა კოდს წერ. Biome ავტომატურად შეამოწმებს.
