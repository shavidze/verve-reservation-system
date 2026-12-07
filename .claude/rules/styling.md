---
paths:
  - "src/**/*.tsx"
  - "src/index.css"
---

# Styling (Tailwind v4, design tokens)

Tokens are defined with `@theme` in `src/index.css`. More detail in `docs/design/`.

## Allowed

- Tailwind utility classes only. Conditional classes with `cn()` from `~/lib/utils`.
- Colours:
  - `cream-50..300`: warm backgrounds (`cream-50` #faf5f0 is the page background).
  - `primary-50..950`: warm brown, `primary-500` #8b6f5c for buttons and active states.
  - `accent-50..900`: rose gold accents.
  - Neutrals: `gray-900` headings, `gray-700` body, `gray-500` secondary, `gray-400` hints.
  - Status and semantic colours use standard Tailwind palettes (there are no `status-*` tokens):
    scheduled blue, completed green, cancelled gray, no-show red, errors `red-*`, success `green-*`,
    warnings `amber-*`. For appointment status use `StatusBadge` (`src/components/ui/Badge.tsx`).
- Spacing from the 4px scale (`p-4`, `gap-2`, `space-y-6`). Radius: `rounded-lg` buttons/inputs/cards,
  `rounded-xl` large cards and modals, `rounded-full` badges/avatars.
- Mobile-first responsive (`p-4 md:p-6`). Desktop has the sidebar, mobile the bottom nav.
  Touch targets at least 44px (`min-h-11`).
- Always style states: `hover:`, `focus:ring-2 focus:ring-primary-500`,
  `disabled:opacity-50 disabled:cursor-not-allowed`, `transition-colors`.

## Common patterns

```tsx
<div className="bg-white rounded-xl shadow-sm border border-cream-200 p-4" />          // card
<div className="bg-cream-50 rounded-lg border-l-4 border-primary-500 p-3" />            // appointment card
<h1 className="text-2xl font-bold text-gray-900" />                                     // page title
```

## Not allowed

- Inline `style={{...}}` (except values computed at runtime, e.g. a specialist's colour from the API),
  `.css` files per component, CSS modules.
- Hard-coded hex or arbitrary values in classes: `bg-[#8b6f5c]`, `p-[15px]`.
