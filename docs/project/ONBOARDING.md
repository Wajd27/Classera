# Onboarding and backfill (stub)

Use this checklist when importing a new institute or refreshing demo environments. Automate with scripts in `web/scripts/` or `database/scripts/` as you mature operations.

## New institute (manual)

1. Create `institutes` row (name, slug, active).
2. Create `users` for manager(s) and `institute_managers` links.
3. Add teachers (`users` + `teachers`) and students (`users` + `students`) as needed.
4. Run [`web/prisma/seed.ts`](../../web/prisma/seed.ts) only on **empty** DBs; otherwise use controlled SQL fixtures.

## Backfill ideas (future scripts)

- Import students from CSV → `users` + `students` + optional enrollments.
- Copy course templates across institutes (respect `institute_id` and RLS).

## Related

- [DEPLOYMENT.md](DEPLOYMENT.md) — production env and role
- [CI_AND_TESTING.md](CI_AND_TESTING.md) — what runs on every push (`web/`)
- [database/README.md](../database/README.md) — schema order
