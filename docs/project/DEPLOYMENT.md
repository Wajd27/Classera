# Deploying Classera Web (production)

Checklist for shipping the Next.js app in `web/` with a **non–superuser** database role, **RLS enforced**, and correct **NextAuth** configuration.

---

## 0. Production readiness verification

After `DATABASE_URL` points at your app role:

1. **SQL checks** — From `psql` using the **same** credentials as the app (not superuser):

   ```bash
   psql "$DATABASE_URL" -f database/scripts/verify_production_rls.sql
   ```

   Expect **`rolbypassrls = false`** for `current_user` and **`rls_enabled = true`** on listed tables.

2. **Automated smoke (optional)** — With the deployed base URL and optional cookie session:

   ```bash
   cd web
   npx tsx scripts/smoke-deploy.ts https://your-app.example.com
   ```

   Calls **`GET /api/health`** (liveness) and **`GET /api/health/ready`** (database); set `SMOKE_SESSION_COOKIE` to also hit a tenant API (see script header).

---

## 1. Database: schema and RLS

1. Apply the SQL schema and policies in order (see [database/README.md](../../database/README.md)): core schema files, then **`database/policies/rls_policies.sql`**.
2. Confirm RLS is enabled (policies file runs `ALTER TABLE … ENABLE ROW LEVEL SECURITY`).
3. Do **not** point production `DATABASE_URL` at `postgres` or any role with **`BYPASSRLS`**.

---

## 2. Application role (`classera_app`)

Use the template script (run as a **superuser** or owner after all tables exist):

- **[database/scripts/grant_classera_app_role.sql](../../database/scripts/grant_classera_app_role.sql)**

Edit the password and database name, then execute with `psql`. The script:

- Creates **`classera_app`** with **`LOGIN`** and **`NOBYPASSRLS`** (default for non-superusers).
- Grants **`CONNECT`**, schema **`USAGE`** on **`public`** and **`auth`**, DML on tables in **`public`**, sequences, and **`EXECUTE`** on functions in **`auth`** (needed for RLS helpers such as `auth.user_id()`).

**`ALTER DEFAULT PRIVILEGES`** only affects objects created **later** by the role that runs those statements. If migrations run as another user, re-run the default-privilege grants as that user or repeat grants after new tables appear.

**Connection string** (use TLS in production):

```text
postgresql://classera_app:YOUR_PASSWORD@HOST:5432/classera?sslmode=require
```

Hosted providers (Neon, Supabase, RDS, etc.) often create a non-superuser for you: still verify the role is **not** `BYPASSRLS` (`SELECT rolname, rolbypassrls FROM pg_roles WHERE rolname = current_user`).

---

## 3. Environment variables (production)

Set these in your host (Vercel, Fly, Docker, etc.):

| Variable | Required | Notes |
|----------|----------|--------|
| **`DATABASE_URL`** | Yes | App role URL; prefer `sslmode=require` (or provider equivalent). |
| **`NEXTAUTH_URL`** | Yes | **Exact** public origin, e.g. `https://app.example.com` (no trailing slash). Must match the URL users open in the browser. |
| **`NEXTAUTH_SECRET`** | Yes | Strong secret (e.g. `openssl rand -base64 32`). Same value across all instances. |
| **`NODE_ENV`** | Usually automatic | Platform sets `production`. |
| **`APP_VERSION`** | No | Overrides health `version` in `GET /api/health`; else `package.json` or `VERCEL_GIT_COMMIT_SHA`. |
| **`VERCEL_GIT_COMMIT_SHA`** | Auto on Vercel | Used for health `version` short SHA when set. |
| **`BLOB_READ_WRITE_TOKEN`** | If using Vercel Blob | Only if you enable uploads per [web/.env.local.example](../../web/.env.local.example). |
| **`UPSTASH_REDIS_REST_URL`** | Recommended in production | With **`UPSTASH_REDIS_REST_TOKEN`**, enables rate limiting on `POST /api/auth/*` and registration ([web/lib/rate-limit.ts](../../web/lib/rate-limit.ts)). If unset, limits are **off**. |
| **`UPSTASH_REDIS_REST_TOKEN`** | Recommended in production | Pair with `UPSTASH_REDIS_REST_URL`. |

See also [web/.env.production.example](../../web/.env.production.example) (copy-friendly list, no secrets).

---

## 4. CI on `main`

The **Web CI** workflow ([`.github/workflows/web-ci.yml`](../../.github/workflows/web-ci.yml)) runs on pushes/PRs that touch `web/**` or the workflow file. It provisions **PostgreSQL 16** as a service, installs dependencies with **`npm ci`**, creates **`uuid-ossp`** via **`psql`** (not Prisma), runs **`prisma db push`**, then **unit tests**, **integration tests** (when `CI=true`), **ESLint**, **TypeScript**, **`next build`**, and **Playwright** smoke tests against **`next start`**.

**Details, env vars, and troubleshooting:** **[CI_AND_TESTING.md](CI_AND_TESTING.md)**.

**Recommended GitHub settings**

1. **Settings → Branches → Branch protection** for `main`: require the **Web CI** / `build` check before merge.
2. Use **pull requests** into `main`** so CI runs on the PR; merging runs CI again on `main` for the same commit if `web/**` changed.
3. You can trigger a manual run: **Actions → Web CI → Run workflow** (`workflow_dispatch`).

**Note:** GitHub may show a **Node.js 20 deprecation** warning for `actions/checkout` / `actions/setup-node` runtimes. That refers to the **Action’s** embedded Node, not necessarily your app. This workflow pins **Node 22** for `npm` / `next` / `vitest` via `setup-node`.

---

## 5. Deploy the Next.js app

### Vercel (common)

1. Import the repo; set **Root Directory** to **`web`**.
2. **Framework preset:** Next.js.
3. Add environment variables (section 3).
4. **Production branch:** `main` (or your release branch).
5. Redeploy after changing `NEXTAUTH_URL` or secrets.

### Other hosts (Node)

- **Build:** `cd web && npm ci && npx prisma generate && npm run build`
- **Start:** `cd web && npm start` (set `PORT` if required)
- Run migrations/schema on the server DB **before** switching traffic; Prisma in this repo is often used with `db push` in dev—production should follow your chosen migration process (SQL pipeline or Prisma Migrate when adopted).

---

## 6. Smoke checks after deploy

1. **`GET /api/health`** — Expect `200`, `data.checks: "live"`, `data.service`, `data.version`.
2. **`GET /api/health/ready`** — Expect `200`, `data.database: "connected"` (or `503` if Postgres is unreachable).
3. **Login** — Open `NEXTAUTH_URL` in the browser, sign in; confirm session and dashboard load.
4. **Logs** — API errors emit **JSON lines** via `lib/logger` (search by `msg` keys such as `database_error`).

---

## 7. Related docs

- [CI and testing](CI_AND_TESTING.md) — GitHub Actions workflow, local parity, troubleshooting
- [Migrations — Prisma vs SQL](MIGRATIONS.md)
- [Operations — backups & monitoring](OPERATIONS.md)
- [Security model — production RLS & app role](../database/security_model.md#production-application-database-role-and-rls)
- [MVP phase 1 changelog](MVP_PHASE1_CHANGELOG.md)
