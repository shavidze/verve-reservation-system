---
name: new-component
description: ახალი React კომპონენტის შექმნა პროექტის პატერნებით. გამოიყენე როცა ახალი UI ან feature კომპონენტი იქმნება.
argument-hint: [ComponentName - აღწერა]
allowed-tools: Read, Write, Bash, Glob
---

შექმენი ახალი კომპონენტი პროექტის პატერნების მიხედვით.

## არგუმენტი

$ARGUMENTS - კომპონენტის სახელი და აღწერა (მაგ: "TimeSlotPicker - დროის სლოტების არჩევა")

## წესები

წაიკითხე და დაიცავი ეს primitives:
- @primitives/COMPONENT_PATTERNS.md
- @primitives/TAILWIND_FIRST.md
- @primitives/DESIGN_TOKENS.md
- @primitives/TYPESCRIPT_STRICT.md
- @primitives/IMPORT_CONVENTIONS.md

## პროცესი

1. დაადგინე კომპონენტის ტიპი: UI (`src/components/ui/`) თუ feature (`src/components/[feature]/`)
2. შექმენი ფაილი @template.md ტემპლეიტით
3. გაუშვი `npx biome check --fix` შექმნილ ფაილზე
4. აჩვენე checklist - რა დაკმაყოფილდა
