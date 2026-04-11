# CI and testing (Classera Web)

This document describes **GitHub Actions** for the Next.js app in `web/`, how it differs from a local machine, and how to run the same checks locally.

---

## Workflow

| Item | Detail |
|------|--------|
| **File** | [`.github/workflows/web-ci.yml`](../../.github/workflows/web-ci.yml) |
| **Triggers** | Push / PR when `web/**` or the workflow file changes; manual **Run workflow** (`workflow_dispatch`). |
| **Runner** | `ubuntu-latest` |
| **Job** | Single job `build` (name shown in GitHub UI). |

### Job environment

- **`DATABASE_URL`** — `postgresql://postgres:postgres@127.0.0.1:5432/classera?sslmode=disable`
  - **`127.0.0.1`** avoids IPv6 (`localhost` → `::1`) issues with the mapped Postgres port.
  - **`sslmode=disable`** matches the ephemeral Postgres service (no TLS).
- **Node** — Version **22** (see `actions/setup-node` in the workflow).
- **`CI`** — Set to `true` by GitHub Actions globally, which **enables** integration tests (see below).

### Postgres service

- Image: `postgres:16-alpine`
- User / password / DB: `postgres` / `postgres` / `classera`
- Port: host `5432` mapped to the service.

### Steps (in order)

1. **Checkout** — `actions/checkout@v4`
2. **Setup Node** — `actions/setup-node@v4`, npm cache on `web/package-lock.json`
3. **Install** — `npm ci` (working directory `web/`)
4. **Prisma generate** — `npx prisma generate`
5. **Enable uuid-ossp + push schema**
   - Installs **`postgresql-client`** (`apt`) and uses **`psql`** to run `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`
   - Waits up to **60s** for `SELECT 1` against `127.0.0.1:5432`
   - Runs **`npx prisma db push --skip-generate`**
   - *Rationale:* Prisma + `tsx` for extension creation was flaky in CI; `psql` is deterministic. Local dev can still run `npx tsx web/scripts/ci-enable-uuid.ts` before `db push` if needed.
6. **Unit tests** — `npm test` (Vitest: `lib/**/*.test.ts`, `tests/api/**/*.test.ts`)
7. **Integration tests** — `npm run test:integration` (runs when `CI=true`; see [Integration tests](#integration-tests))
8. **Lint** — `npm run lint`
9. **Typecheck** — `npx tsc --noEmit`
10. **Build** — `npm run build` with `NEXTAUTH_SECRET` and `NEXTAUTH_URL` (127.0.0.1:3001)
11. **Playwright browser** — `npx playwright install --with-deps chromium`
12. **E2E** — `npm run test:e2e` with `CI=true`, same `DATABASE_URL`, `PLAYWRIGHT_BASE_URL` / `NEXTAUTH_URL` on **127.0.0.1:3001**

---

## Integration tests

- **Config:** [`web/vitest.integration.config.ts`](../../web/vitest.integration.config.ts)
- **Files:** `web/tests/integration/**/*.test.ts`
- **When they run**
  - **CI:** Always (GitHub sets `CI=true`).
  - **Local:** Only if `CI=true` or `RUN_INTEGRATION_TESTS=1`.
- **Database:** Requires **`DATABASE_URL`** and a schema matching Prisma (e.g. `npx prisma db push` after Postgres is up).
- **Env loading:** [`web/tests/integration/dotenv-setup.ts`](../../web/tests/integration/dotenv-setup.ts) loads `web/.env.local` when **not** in CI.

---

## E2E (Playwright)

- **Config:** [`web/playwright.config.ts`](../../web/playwright.config.ts)
- **Tests:** [`web/e2e/smoke.spec.ts`](../../web/e2e/smoke.spec.ts) — login page, `/dashboard` redirect when logged out, `/api/health`, `/api/health/ready`
- **CI:** `next start -p 3001` after `npm run build`; **`/api/health/ready`** must connect to Postgres (same `DATABASE_URL` as earlier steps).
- **Local:** `npm run test:e2e` starts **`npm run dev`** when `CI` is unset; use port **3001** or free the port if the dev server is already running.
- **Artifacts:** `web/test-results/` and `web/playwright-report/` are listed in [`web/.gitignore`](../../web/.gitignore).

---

## Prisma `db push` vs production SQL

`prisma db push` in CI applies [`web/prisma/schema.prisma`](../../web/prisma/schema.prisma) to an empty database. It does **not** recreate every PostgreSQL feature from the hand-written SQL under `database/schema/`.

**Known difference — `teacher_salaries`:** In SQL ([`database/schema/05_accounting_tables.sql`](../../database/schema/05_accounting_tables.sql)), `gross_salary`, `total_deductions`, and `net_salary` are **`GENERATED ALWAYS AS (...) STORED`**. Prisma cannot model that on `db push`, so those columns are **plain nullable decimals** in Prisma for CI compatibility. Production databases built from **SQL** keep the generated columns. See [MIGRATIONS.md](MIGRATIONS.md).

---

## Troubleshooting

| Symptom | Likely cause | What to do |
|--------|----------------|------------|
| CI fails at **uuid / db push** | Schema/Postgres error | Read the step log; fix Prisma schema or SQL drift ([MIGRATIONS.md](MIGRATIONS.md)). |
| CI fails at **integration** | DB unreachable or schema mismatch | Ensure earlier `db push` succeeded; check `DATABASE_URL` in workflow. |
| CI fails at **E2E readiness** | App cannot reach DB | Confirm `DATABASE_URL` on the E2E step matches the job; check `next start` logs in the run. |
| Local **E2E** “port already in use” | Dev server on 3001 | Stop the other process or run with `CI=true` after `npm run build`. |
| Annotation: **Node 20 deprecated** (Actions) | GitHub deprecation of the **Actions** runtime for `checkout` / `setup-node` | Informational; app uses Node **22** via `setup-node`. Upgrade action majors when GitHub documents stable v5+ defaults. |

---

## Related documentation

- [DEPLOYMENT.md](DEPLOYMENT.md) — production env, RLS, smoke checks
- [MIGRATIONS.md](MIGRATIONS.md) — SQL-first vs Prisma workflow
- [MVP_PHASE1_CHANGELOG.md](MVP_PHASE1_CHANGELOG.md) — shipped features and backlog
- Root [README.md](../../README.md#testing) — quick testing commands
