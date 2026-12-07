# DESIGN_TOKENS

## Design Token System (Aesthetic Center Theme)

ყველა token განსაზღვრულია `src/app/globals.css`-ში `@theme` directive-ით (Tailwind v4).

### Color System

#### Cream (თბილი ფონები)
```
cream-50:   #faf5f0    (მთავარი ფონი)
cream-100:  #f5ede4
cream-200:  #ebe0d3
cream-300:  #ddd0bf
```

#### Primary (warm brown - ელეგანტური)
```
primary-50:  #faf7f5    primary-500: #8b6f5c
primary-100: #f0e8e2    primary-600: #7a5f4d
primary-200: #e1d1c5    primary-700: #6b5040
primary-300: #c9ad9a    primary-800: #5a4236
primary-400: #ab8a74    primary-900: #4a362d
                        primary-950: #2d1f1a
```

#### Accent (rose gold)
```
accent-50:  #fdf2f4     accent-500: #c97a7e
accent-100: #fbe5e8     accent-600: #b5666a
accent-200: #f7ccd1     accent-700: #9a5356
accent-300: #f0a8af     accent-800: #804549
accent-400: #e48b91     accent-900: #6c3b3e
```

#### Status Colors (ჯავშნის სტატუსები)
```
status-scheduled:   #3b82f6   (ლურჯი - SCHEDULED)
status-completed:   #22c55e   (მწვანე - COMPLETED)
status-cancelled:   #9ca3af   (ნაცრისფერი - CANCELLED)
status-noshow:      #ef4444   (წითალი - NO_SHOW)
```

#### Semantic Colors
```
danger:  #ef4444     (წითელი - შეცდომა, წაშლა)
success: #22c55e     (მწვანე - წარმატება)
warning: #f59e0b     (ყვითალი - გაფრთხილება)
info:    #3b82f6     (ლურჯი - ინფორმაცია)
```

### Typography

```tsx
// Font
font-sans: 'Noto Sans Georgian', sans-serif

// Headings
<h1 className="text-2xl font-bold text-gray-900" />
<h2 className="text-xl font-semibold text-gray-900" />
<h3 className="text-lg font-medium text-gray-900" />

// Body
<p className="text-base text-gray-700" />
<span className="text-sm text-gray-500" />
<small className="text-xs text-gray-400" />
```

### Spacing Scale

| Class | Value | გამოყენება |
|-------|-------|------------|
| `gap-1`, `p-1` | 4px | Tight spacing |
| `gap-2`, `p-2` | 8px | Small spacing |
| `gap-3`, `p-3` | 12px | Compact |
| `gap-4`, `p-4` | 16px | Default |
| `gap-6`, `p-6` | 24px | Card padding |
| `gap-8`, `p-8` | 32px | Section spacing |

### Border Radius

```
rounded-md:  0.375rem   (buttons, inputs)
rounded-lg:  0.5rem     (cards)
rounded-xl:  0.75rem    (large cards, modals)
rounded-full: 9999px    (avatars, badges)
```

### არასწორი მაგალითი

```tsx
// არა - hardcoded hex
<div className="bg-[#8b6f5c]" />

// არა - arbitrary values
<div className="p-[15px] mt-[23px]" />

// სწორი - design tokens
<div className="bg-primary-500 p-4 mt-6" />
```

## როდის გამოვიყენო?

როცა ფერებს, spacing-ს ან typography-ს იყენებ.
