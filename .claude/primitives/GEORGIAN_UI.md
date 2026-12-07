# GEORGIAN_UI

## ქართული ინტერფეისის სტანდარტი

### ენის განაწილება

| სად | ენა | მაგალითი |
|-----|-----|---------|
| UI ტექსტი | ქართული | "იტვირთება...", "ძიება", "შენახვა" |
| Button labels | ქართული | "დამატება", "გაუქმება", "დადასტურება" |
| Placeholders | ქართული | "მოძებნე კლიენტი..." |
| Error messages | ქართული | "სავალდებულო ველი" |
| Toast messages | ქართული | "ჯავშანი წარმატებით შეიქმნა" |
| Empty states | ქართული | "ჯავშნები ვერ მოიძებნა" |
| Code (variables) | ინგლისური | `handleSubmit`, `isLoading` |
| Technical terms | ინგლისური | API, SMS, PWA |

### სწორი მაგალითი

```tsx
// Buttons
<Button>ჩაწერა</Button>
<Button variant="danger">გაუქმება</Button>
<Button disabled>იტვირთება...</Button>

// Empty state
<p className="text-gray-500 text-center py-8">
  ჯავშნები ვერ მოიძებნა
</p>

// Form labels
<Input label="სახელი" placeholder="მაგ. მარიამ" />
<Input label="ტელეფონი" placeholder="5XX XXX XXX" />

// Toast
toast.success('ჯავშანი წარმატებით შეიქმნა');
toast.error('შეცდომა მოხდა, სცადეთ თავიდან');

// Date formatting
toLocaleDateString('ka-GE')
```

### დომეინის ტერმინოლოგია

| ინგლისური | ქართული |
|-----------|---------|
| Appointment | ჯავშანი |
| Client | კლიენტი |
| Service | პროცედურა / სერვისი |
| Schedule | ჩაწერა |
| Calendar | კალენდარი |
| Reminder | შეხსენება |
| Status | სტატუსი |
| Duration | ხანგრძლივობა |
| Date | თარიღი |
| Time | დრო |

### სტატუსების ქართული ვერსიები

| Status | ქართული |
|--------|---------|
| SCHEDULED | დაგეგმილი |
| COMPLETED | შესრულებული |
| CANCELLED | გაუქმებული |
| NO_SHOW | არ გამოცხადდა |

### i18n Pattern

```typescript
// src/i18n/ka.ts
export const ka = {
  appointment: {
    title: 'ჯავშანი',
    new: 'ახალი ჯავშანი',
    list: 'ჯავშნების სია',
    // ...
  },
  status: {
    SCHEDULED: 'დაგეგმილი',
    COMPLETED: 'შესრულებული',
    CANCELLED: 'გაუქმებული',
    NO_SHOW: 'არ გამოცხადდა',
  },
  // ...
};
```

### არასწორი მაგალითი

```tsx
// არა - ინგლისური UI
<Button>Book Appointment</Button>
<p>No appointments found</p>
toast.success('Appointment created successfully');
```

## როდის გამოვიყენო?

ყოველთვის, როცა user-facing ტექსტს წერ.
