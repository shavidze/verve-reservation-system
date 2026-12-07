---
paths:
  - "src/**/*.tsx"
  - "src/i18n/**"
---

# Georgian UI

The product UI is Georgian. Code identifiers, comments and technical terms (API, SMS, PWA) are English.

- Every user-facing string (labels, buttons, placeholders, toasts, empty states, errors) is Georgian
  and lives in `src/i18n/ka.ts` (`ka.appointment.new`, `ka.common.save`, ...). Add new keys there
  instead of hard-coding text in components.
- Industry-dependent nouns go through `term()` from `useTenant()`: an aesthetics centre says
  "კლიენტი / სპეციალისტი / სერვისი", a dental clinic "პაციენტი / ექიმი / პროცედურა".
  Example: `term('clients', ka.nav.clients)`.
- Backend error messages are already Georgian: show `BackendError.message` as is.
- Status labels come from `ka.status` (SCHEDULED "დაგეგმილი", COMPLETED "შესრულებული",
  CANCELLED "გაუქმებული", NO_SHOW "არ გამოცხადდა").

Core terms: appointment "ჯავშანი", client "კლიენტი", service "სერვისი" / "პროცედურა",
booking "ჩაწერა", reminder "შეხსენება", duration "ხანგრძლივობა", date "თარიღი", time "დრო".

```tsx
<Button>{ka.appointment.book}</Button>            // "ჩაწერა"
toast.success('ჯავშანი წარმატებით შეიქმნა');       // prefer a ka.ts key
<Button>Book appointment</Button>                 // wrong: English UI text
```
