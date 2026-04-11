# Database migrations (production discipline)

This repo’s **source of truth** for PostgreSQL shape is the SQL under [`database/schema/`](../database/) plus [`database/policies/rls_policies.sql`](../database/policies/rls_policies.sql). Local development often uses `npx prisma db push` against [`web/prisma/schema.prisma`](../../web/prisma/schema.prisma).

## When `db push` is not enough

Before production traffic:

1. **Version every change** — Keep numbered SQL files or a migration tool so every environment applies the same steps in order.
2. **Prefer Prisma Migrate** (optional adoption) — `prisma migrate dev` / `migrate deploy` generates SQL from schema diffs; review generated SQL for RLS and extensions.
3. **Never rely on BYPASSRLS** for the app role — See [DEPLOYMENT.md](DEPLOYMENT.md) and [security_model.md](../database/security_model.md).

## Practical workflow

- **New column/table:** Add SQL in `database/schema/` (or a dated migration folder), apply on staging, update `schema.prisma` (`db pull` or hand-edit), run `prisma generate`.
- **RLS change:** Edit `rls_policies.sql` (or a follow-up policy file), apply as superuser, re-verify with [`database/scripts/verify_production_rls.sql`](../database/scripts/verify_production_rls.sql).

## Prisma `db push` vs SQL schema (drift to know about)

GitHub CI and many local setups use **`npx prisma db push`** against [`web/prisma/schema.prisma`](../../web/prisma/schema.prisma). The **canonical** production shape for this repo is still the ordered SQL under [`database/schema/`](../database/) plus [`database/policies/rls_policies.sql`](../database/policies/rls_policies.sql).

### `teacher_salaries` computed columns

In [`database/schema/05_accounting_tables.sql`](../database/schema/05_accounting_tables.sql), these columns are **PostgreSQL generated (stored)**:

- `gross_salary`
- `total_deductions`
- `net_salary`

PostgreSQL does **not** allow `DEFAULT` expressions that reference other columns. Prisma’s `@default(dbgenerated("…"))` maps to `DEFAULT`, so those definitions **break `db push`**. The Prisma schema therefore models them as **optional `Decimal` columns without DB defaults** so CI and `db push` succeed.

**Implications**

- **SQL-first production:** Keep using the SQL file; generated columns behave as designed.
- **Prisma-only DB (e.g. fresh CI):** Inserts/updates must supply those three fields in application code if you need them populated, or add triggers / migrate to SQL when you adopt the full schema.

Full CI and test context: **[CI_AND_TESTING.md](CI_AND_TESTING.md)**.

---

## Rollback

Managed providers use snapshots / PITR. For SQL-only rollback, keep `DOWN` scripts or restore from backup (see [OPERATIONS.md](OPERATIONS.md)).
