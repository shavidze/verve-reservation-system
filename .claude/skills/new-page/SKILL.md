---
name: new-page
description: ახალი React გვერდის შექმნა Vite SPA-ში. გამოიყენე როცა ახალი route/გვერდი იქმნება.
argument-hint: [/path - აღწერა]
allowed-tools: Read, Write, Bash, Glob
---

შექმენი ახალი გვერდი Vite + React Router პატერნით.

## არგუმენტი

$ARGUMENTS - გვერდის path და აღწერა (მაგ: "/appointments/new - ახალი ჯავშნის შექმნა")

## წესები

წაიკითხე და დაიცავი ეს primitives:
- @primitives/REACT_ROUTER.md
- @primitives/COMPONENT_PATTERNS.md
- @primitives/TAILWIND_FIRST.md
- @primitives/TYPESCRIPT_STRICT.md
- @primitives/DIRECT_API.md
- @primitives/IMPORT_CONVENTIONS.md

## შესაქმნელი ფაილები

1. `src/pages/FeaturePage.tsx` - გვერდის კომპონენტი (named export)
2. `src/App.tsx` - Route registration

## პროცესი

1. დაადგინე route path
2. შექმენი page component `src/pages/`-ში
3. დაამატე Route `src/App.tsx`-ში
4. გაუშვი `npx biome check --fix` შექმნილ ფაილებზე
5. აჩვენე checklist - რა დაკმაყოფილდა
