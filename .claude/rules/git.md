# Git

- Commit messages in English: `type(scope): short imperative description`
  (`feat`, `fix`, `refactor`, `style`, `docs`, `chore`), lowercase, no trailing period.
  Example: `feat(appointments): add list view filters`.
- Stage specific files; avoid `git add .` / `git add -A`.
- Never force-push `main`, never use `--no-verify`, and do not push unless asked.
- Never commit `.env*` files with real values, `node_modules/` or `dist/`.
