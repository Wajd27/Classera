# Deferred: operations and engineering hygiene

Parked here so feature work can stay in focus. Revisit when you are ready to ship or harden the repo.

## Ship to production

1. Deploy (e.g. Vercel) with root `web/`; env vars from `web/.env.production.example` and [DEPLOYMENT.md](DEPLOYMENT.md).
2. Production DB: apply SQL + RLS from `database/`; app role without `BYPASSRLS`; run `database/scripts/verify_production_rls.sql` as that role.
3. Smoke: `GET /api/health`, `GET /api/health/ready`, browser login, one tenant-scoped list.

## Repo and test maturity

4. Branch protection on `main`: require Web CI (see [DEPLOYMENT.md](DEPLOYMENT.md) §4).
5. Local integration: Postgres up, then `RUN_INTEGRATION_TESTS=1 npm run test:integration` in `web/` ([CI_AND_TESTING.md](CI_AND_TESTING.md)).
6. Optional: E2E with a real logged-in user (seed creds in CI, extend Playwright beyond smoke).

## Product (also listed under feature backlog in [MVP_PHASE1_CHANGELOG.md](MVP_PHASE1_CHANGELOG.md))

7. Exams: manual grading, analytics, timed/randomized delivery ([EXAMS_SCOPE.md](EXAMS_SCOPE.md)).
8. Onboarding/backfill: automate [ONBOARDING.md](ONBOARDING.md) ideas (CSV import, course templates).

*Created: 2026-04-11 — “save for later” from roadmap discussion.*
