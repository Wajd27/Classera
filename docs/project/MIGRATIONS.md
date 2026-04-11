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

## Rollback

Managed providers use snapshots / PITR. For SQL-only rollback, keep `DOWN` scripts or restore from backup (see [OPERATIONS.md](OPERATIONS.md)).
