# Classera documentation

All project documentation lives under `docs/` (except the root `README.md`).

## Layout

| Folder | Contents |
|--------|----------|
| [design/](design/) | Visual design and UI tokens |
| [project/](project/) | Architecture notes, data structure, recovery reports |
| [archive/](archive/) | Completed milestones and historical write-ups |
| [database/](database/) | Schema descriptions, API reference, security, sessions |

## Quick links

- [MVP phase 1 changelog](project/MVP_PHASE1_CHANGELOG.md)
- [CI and testing](project/CI_AND_TESTING.md) — GitHub Actions, Vitest, Playwright, Prisma vs SQL caveats
- [Production deployment](project/DEPLOYMENT.md) — DB role, RLS, NextAuth, CI, Vercel
- [Operations](project/OPERATIONS.md) — backups, monitoring, incidents
- [Migrations discipline](project/MIGRATIONS.md) — production SQL / Prisma workflow
- [Super admin login](project/SUPER_ADMIN_LOGIN.md) — `users` vs `super_admins`
- [Onboarding / backfill](project/ONBOARDING.md) — stub checklist for new tenants
- [Deferred operations](project/DEFERRED_OPERATIONS.md) — deploy / branch protection / E2E login (parked for later)
- [Exams scope](project/EXAMS_SCOPE.md) — API + dashboard UI
- **Testing:** `cd web && npm test` (unit + mocked API route handlers); integration `npm run test:integration` in CI; E2E `npm run build && npm run test:e2e` (Playwright; see [root README](../README.md#testing))
- **CI:** [`.github/workflows/web-ci.yml`](../.github/workflows/web-ci.yml) — full narrative in [CI_AND_TESTING.md](project/CI_AND_TESTING.md)
- [Design system](design/DESIGN_SYSTEM.md)
- [Data structure overview](project/data-structure.md)
- [Database schema reference](database/database_schema.md)
- [API endpoints](database/api_endpoints.md)
- [Security model](database/security_model.md)
- [Session management](database/session_management_guide.md)
