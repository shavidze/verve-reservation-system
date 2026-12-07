# IMPORT_CONVENTIONS

## Import წესები

### Path Alias

```typescript
// სწორი - ~/ alias
import { api } from '~/lib/api';
import { Button } from '~/components/ui/Button';
import type { Appointment } from '~/lib/types';

// არასწორი - relative paths
import { Button } from '../../../components/ui/Button';
```

### Import Ordering

```typescript
// 1. React Router
import { Link, useNavigate, useParams } from 'react-router-dom';

// 2. React
import { useState, useEffect } from 'react';

// 3. Third-party
import toast from 'react-hot-toast';

// 4. Components (~/components)
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';

// 5. Lib (~/lib)
import { api } from '~/lib/api';
import { cn } from '~/lib/utils';
import { formatDateGe } from '~/lib/utils/date';

// 6. Hooks (~/lib/hooks)
import { useDebounce } from '~/lib/hooks/useDebounce';

// 7. i18n
import { ka } from '~/i18n/ka';

// 8. Icons (lucide-react)
import { Calendar, Clock, Phone, User, Search } from 'lucide-react';

// 9. Type imports (ცალკე)
import type { Appointment, Client, Service } from '~/lib/types';
import type { ReactNode } from 'react';
```

### Type Imports

```typescript
// სწორი - import type ცალკე
import type { Appointment, Client } from '~/lib/types';
import type { ReactNode } from 'react';

// სწორი - inline type import
import { type Appointment, AppointmentStatus } from '~/lib/types';
```

### Icon Imports

```typescript
// სწორი - named imports from lucide-react
import { Calendar, Clock, Phone, User, Plus, Search, X } from 'lucide-react';
```

## როდის გამოვიყენო?

ყოველთვის, როცა import-ებს წერ.
