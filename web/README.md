# Classera Web

Next.js 14 application for Classera: dashboard UI, marketing pages, and API routes (`app/api`), with Prisma for PostgreSQL.

## Quick start

1. **Install dependencies**

```bash
cd web
npm install
```

2. **Environment**

```bash
copy .env.local.example .env.local
# Set DATABASE_URL, NEXTAUTH_SECRET, etc.
```

3. **Prisma**

```bash
npx prisma generate
npx prisma db push
# Optional: npx prisma db pull
```

Use `db push` (or the SQL flows in `../database/`) so the database matches `prisma/schema.prisma` before relying on the API or integration tests.

**`uuid-ossp`:** If `db push` errors on `uuid_generate_v4()`, run `npx tsx scripts/ci-enable-uuid.ts` once (or apply `../database/scripts/enable_uuid.sql`). GitHub CI uses `psql` for this step; see [../docs/project/CI_AND_TESTING.md](../docs/project/CI_AND_TESTING.md).

**Prisma vs hand-written SQL:** Some tables differ when using `db push` only (e.g. `teacher_salaries` generated columns). Production should follow [../docs/project/MIGRATIONS.md](../docs/project/MIGRATIONS.md).

4. **Dev server**

```bash
npm run dev
```

Visit [http://localhost:3001](http://localhost:3001).

## Project structure

```
web/
├── app/                 # App Router (pages + API routes)
├── components/          # Shared UI (e.g. shadcn)
├── features/            # MVVM-style feature modules (model / view-model / view)
├── lib/                 # Auth, DB, validators, helpers
├── tests/api/           # Vitest route-handler tests (mocked auth / DB)
├── tests/integration/   # Vitest + PostgreSQL (tenant isolation)
├── prisma/              # schema.prisma, seed
├── package.json
├── tsconfig.json
└── next.config.js
```

## Scripts

- `npm run dev` — development server on **port 3001** (`next dev -p 3001`)
- `npm run build` — production build
- `npm start` — production server
- `npm run db:generate` — Prisma client
- `npm run db:studio` — Prisma Studio
- `npm run db:seed` — seed script
- `npm test` — Vitest: unit tests (`lib/**/*.test.ts`) and **API route tests** (`tests/api/**/*.test.ts`, mocked `getCurrentUser` / Prisma; no real DB)
- `npm run test:integration` — Vitest integration tests (`tests/integration/**/*.test.ts`). Runs only when `CI=true` (GitHub Actions) or `RUN_INTEGRATION_TESTS=1` is set locally. Loads `DATABASE_URL` from the environment; for local runs, `.env.local` is read by the integration Vitest config (via `dotenv`). Requires a database whose schema matches Prisma (e.g. `npx prisma db push`).
- `npm run test:watch` — Vitest watch mode (default unit config)
- `npm run test:tenant` — same as `npm test` (kept for CI/docs compatibility)
- `npm run test:e2e` — Playwright smoke (`e2e/`). With `CI=true`, expects a prior `npm run build` and uses `next start` (see [../docs/project/CI_AND_TESTING.md](../docs/project/CI_AND_TESTING.md)).

## CI (GitHub Actions)

The same checks run in [`.github/workflows/web-ci.yml`](../.github/workflows/web-ci.yml). Full description: [../docs/project/CI_AND_TESTING.md](../docs/project/CI_AND_TESTING.md).

## Documentation

Database and API reference: [../docs/database/](../docs/database/) · Project / deploy / CI: [../docs/README.md](../docs/README.md)
