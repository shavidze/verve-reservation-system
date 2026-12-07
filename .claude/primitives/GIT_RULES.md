# GIT_RULES

## Git-ის წესები

### აკრძალული

- **არა force push** main/master-ზე
- **არა auto-push** - ჯერ მკითხე, მერე დაფუშე
- **არა `--no-verify`** - hook-ები უნდა გაეშვას
- **არა `git add .`** ან `git add -A` - კონკრეტული ფაილები დაამატე

### Commit Format

```
type(scope): short description in English

type-ები:
- feat: ახალი ფუნქციონალი
- fix: ბაგის გასწორება
- refactor: კოდის რეფაქტორინგი
- style: ფორმატირება
- docs: დოკუმენტაცია
- chore: build, dependencies
```

**Commit messages MUST be in English.**

### სწორი მაგალითი

```bash
git add src/pages/AppointmentsPage.tsx
git add src/components/calendar/CalendarView.tsx

git commit -m "feat(appointments): add calendar view and appointment list"
```

### არასწორი მაგალითი

```bash
git add .
git commit -m "changes"
git push --force origin main
```

### რა არ უნდა ჩაკომიტდეს

- `.env` / `.env.local` (credentials)
- `node_modules/`
- `dist/` (build output)

## როდის გამოვიყენო?

ყოველთვის, როცა git ოპერაციას აკეთებ.
