# Operations: backups, monitoring, incidents

Companion to [DEPLOYMENT.md](DEPLOYMENT.md) for running Classera in production.

---

## Backups and restore

**Define with your provider**

| Provider type | Typical approach |
|---------------|------------------|
| Managed Postgres (Neon, Supabase, RDS, Cloud SQL) | Enable **automated backups** in console; note **retention** and **point-in-time recovery (PITR)** availability. |
| Self-managed | `pg_dump` / WAL archiving; test restores quarterly. |

**Suggested targets**

- **RPO (recovery point objective):** align with provider (e.g. 5–24 hours for daily snapshots, lower with PITR).
- **RTO (recovery time objective):** document steps and rehearse once.

**Restore (high level)**

1. Create a new database instance or database from backup/snapshot (provider-specific).
2. Point staging `DATABASE_URL` at restored DB; run [verify_production_rls.sql](../../database/scripts/verify_production_rls.sql) and app smoke ([smoke-deploy.ts](../../web/scripts/smoke-deploy.ts)).
3. Swap production `DATABASE_URL` only after validation.

---

## External monitoring

1. **Liveness (process up)** — HTTP GET every 1–5 minutes (cheap):

   - URL: `https://<your-domain>/api/health`
   - Expect: **200** and JSON `data.status === "ok"`, `data.checks === "live"` (no database probe).

2. **Readiness (database)** — Same interval or less frequent:

   - URL: `https://<your-domain>/api/health/ready`
   - Expect: **200** and `data.database === "connected"`. **503** means the app cannot reach Postgres.

3. **Alerts** — Notify on consecutive failures or latency above a threshold (e.g. 5s).

4. **Logs** — Ship stdout/stderr from the Node/Vercel runtime to your log platform; filter on JSON `level` / `msg` from [web/lib/logger.ts](../../web/lib/logger.ts).

---

## Liveness vs readiness (implemented)

- **`GET /api/health`** — Liveness only.
- **`GET /api/health/ready`** — Runs `SELECT 1` via Prisma; use this when alerts must reflect DB availability.

---

## Incident checklist

1. Confirm scope (app vs database vs network).
2. Check monitoring and recent deploys.
3. Review structured logs for `database_error`, `rls_context_error`, `health_db_check_failed`.
4. If DB suspected: provider status, connection limits, `verify_production_rls.sql` as app role.

---

## Related

- [CI_AND_TESTING.md](CI_AND_TESTING.md) — automated checks on `main` (health endpoints are exercised in Playwright smoke in CI)
- [DEPLOYMENT.md](DEPLOYMENT.md) — deploy and smoke after release
