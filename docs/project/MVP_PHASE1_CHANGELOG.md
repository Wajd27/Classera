# MVP phase 1 — changelog and handoff

This document records what shipped for the first successful MVP (institute manager dashboard, auth, tenant-scoped data, courses with teachers) and how to operate it.

---

## 1. Authentication and login

| Area | Change |
|------|--------|
| **JWT callback** | Sets `token.sub` and `token.id` to `user.id` so credentials sign-in maps correctly to session. |
| **Institute resolution** | `resolveInstituteIdForUser` prefers primary manager row (`is_primary` desc, `assigned_at` asc); active teacher/student rows ordered; `super_admin` users get a tenant via manager row or first active institute. |
| **JWT institute** | Wrapped in try/catch; failures do not break token issuance. |
| **Session callback** | Uses `token.sub ?? token.id`; re-resolves `institute_id` from DB on each session read; try/catch with fallback to token-stored institute. |
| **NextAuth** | `trustHost: true` so dev works when Next.js uses a non-default port. |
| **Login client** | Treats Auth.js `signIn` as failed when `res.ok === false`; sanitizes `callbackUrl` to same-origin paths only; after success uses `window.location.assign(callbackUrl)` so the session cookie is present on the next document load. |
| **Environment** | `NEXTAUTH_URL` must match the origin you open in the browser (e.g. `http://localhost:3001` if port 3000 is taken). Documented in `.env.local.example`. |

**Files:** `web/lib/auth.ts`, `web/features/auth/view-model/use-login-view-model.ts`, `web/.env.local.example`

---

## 2. Courses and teachers (manager workflow)

| Area | Change |
|------|--------|
| **Create course** | `teacher_id` is **required** in `createCourseSchema` and the new-course form; `updateCourseSchema` keeps teacher optional via preprocess. |
| **Teacher list** | `GET /api/institute/teachers` returns active `teachers` rows for the caller’s institute scope (not only `session.institute_id`); UI loads via `listTeachers()`; `TeacherOptionRow` type. |
| **Teacher select** | Controlled `Select` with validation messages; clears stale IDs when options change. |
| **POST /api/courses** | Resolves `teacher_id` with `teachers.findFirst` (`teachers.id` or `users.id`) in the course’s institute; `TeacherNotFoundError` → 400 with a clear message. |
| **SQL seed comment** | `database/seeds/sample_data.sql` documents that `courses.teacher_id` must use `teachers.id`. |
| **Programmatic seed** | `web/prisma/seed.ts` creates a demo teacher profile so `npx prisma db seed` can satisfy “required teacher” on an empty DB. |

**Files:** `web/lib/validators/course.ts`, `web/app/api/courses/route.ts`, `web/app/api/institute/teachers/route.ts`, `web/features/courses/*`, `web/prisma/seed.ts`, `database/seeds/sample_data.sql`

---

## 2b. Teacher and student dashboards + course enrollment (shipped)

| Area | Change |
|------|--------|
| **Dashboard shell** | `institute_manager`, `super_admin`, `teacher`, and `student` get the full layout (sidebar + topbar). Unknown roles see a short “unavailable” message (no “coming soon” gate for teachers/students). |
| **Navigation** | Sidebar links differ by role (e.g. “My courses”, students see Payments; managers see Users and full Courses). |
| **List/detail APIs** | Courses, sessions, and payments accept role-specific query flags (`teacher_self`, `enrolled`, etc.). User directory list is forbidden for teachers/students; course detail and session access respect teacher assignment and student enrollment. |
| **Writes** | Course/payment creation limited to manager-like roles; students cannot create sessions; teachers may create sessions only for courses they teach. |
| **Enrollments** | `GET/POST /api/courses/[id]/enrollments` (with `?candidates=1` for picker data), `DELETE /api/courses/[id]/enrollments/[enrollmentId]`. Course **Students** tab: add/remove for managers and assigned teachers; picker shows **name and email** (not internal ids). |
| **Settings** | Non-managers get read-only institute fields in UI; `GET /api/institute/current` still used for display where applicable. |
| **Helpers** | `web/lib/teacher-student-scope.ts`, `web/lib/course-enrollment-access.ts`, `web/lib/validators/enrollment.ts`. |

**Files (representative):** `web/app/dashboard/layout.tsx`, `web/components/dashboard/sidebar.tsx`, `web/app/api/courses/**`, `web/app/api/sessions/route.ts`, `web/app/api/payments/route.ts`, `web/app/api/users/**`, `web/features/dashboard-home/*`, `web/features/courses/*`, `web/app/dashboard/**/layout.tsx`, `web/app/dashboard/courses/new/page.tsx`, `web/app/dashboard/settings/page.tsx`

---

## 2c. Local dev server port

| Area | Change |
|------|--------|
| **`npm run dev`** | Runs `next dev -p **3001**` so the origin stays stable for `NEXTAUTH_URL` (set `http://localhost:3001` in `web/.env.local`). |

**Files:** `web/package.json`, `web/.env.local.example`, `web/README.md`

---

## 2d. Operations UI + institute student picker + CI (shipped)

| Area | Change |
|------|--------|
| **New session** | `/dashboard/sessions/new` — form posts to `POST /api/sessions`; course list uses manager or teacher-scoped `GET /api/courses`; students redirected away. |
| **Record payment** | `/dashboard/payments/new` — managers only (layout); posts to `POST /api/payments`; student picker from `GET /api/institute/students`. |
| **Navigation** | Sessions and Payments list pages + dashboard quick actions link to the new flows. |
| **CI** | `.github/workflows/web-ci.yml` runs a **Postgres 16** service, `npx prisma db push`, `npm test` (unit Vitest), `npm run test:integration` (tenant isolation against the DB), **`npm run test:e2e`** (Playwright), then `lint`, `tsc`, `build` in `web/`. |
| **Lint config** | `web/.eslintrc.json` extends `next/core-web-vitals` (non-interactive `next lint`). |

**Files:** `web/app/dashboard/sessions/new/**`, `web/app/dashboard/payments/new/**`, `web/app/api/institute/students/route.ts`, `web/features/sessions/**`, `web/features/payments/**`, `web/lib/*.test.ts`, `web/tests/integration/**`, `web/vitest.config.ts`, `web/vitest.integration.config.ts`, `web/scripts/ci-enable-uuid.ts`, `web/package.json`, `.github/workflows/web-ci.yml`

---

## 3. Multi-tenant API hardening (defense in depth)

PostgreSQL RLS is the long-term source of truth, but many local DBs run **without** RLS or with a **BYPASSRLS** role. List/detail routes now apply **explicit `where` clauses** aligned with policy intent.

**Shared helper:** `web/lib/institute-scope.ts`

- `resolveInstituteScope(tx, user)` → `super_admin` (all), `institute_manager` / `teacher` / `student` (their institute IDs), or none.
- `instituteIdAllowed(scope, instituteId)` for creates.
- `usersWhereForInstituteIds(ids)` for user visibility.

**Routes updated:**

- `GET /api/users`, `GET|PUT|DELETE /api/users/[id]`
- `GET|POST /api/courses`, `GET|PUT|DELETE /api/courses/[id]`
- `GET|POST /api/sessions`, `GET|PUT|DELETE /api/sessions/[id]`
- `GET|POST /api/payments`, `GET|PUT /api/payments/[id]`
- `GET|POST /api/exams`, `GET|PUT|DELETE /api/exams/[id]`
- `GET /api/institute/teachers` (all managed institutes for managers)

**Database policy source:** `database/policies/rls_policies.sql` — includes `super_admin` handling in `auth.user_institute_ids()` for `users.user_type = super_admin` without a `super_admins` row (optional migration file also exists for existing DBs).

---

## 4. Database operations

| Artifact | Purpose |
|----------|---------|
| `database/scripts/enable_uuid.sql` | `CREATE EXTENSION "uuid-ossp";` (Windows-safe quoting for `psql`). |
| `database/scripts/verify_production_rls.sql` | Run as the **application** DB user: `rolbypassrls` check + RLS flags on core tenant tables. |
| `database/scripts/refresh_no_seed.ps1` | Drops `public`, recreates schema `01`–`09` + RLS policies **without** seed SQL. |
| Manual flow | `npx prisma db push --force-reset` requires `PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION` and may need `uuid-ossp` before push; SQL path above is the reliable full reset for this project. |

After a reset: no users until you run `web` `npx prisma db seed` and/or `database/seeds/sample_data.sql`.

**CI:** GitHub applies `uuid-ossp` with **`psql`** then `prisma db push` (see **[CI_AND_TESTING.md](CI_AND_TESTING.md)**). **`teacher_salaries`** generated columns exist in SQL only; Prisma `db push` uses plain nullable columns — see **[MIGRATIONS.md](MIGRATIONS.md)**.

---

## 5. Stopping local dev servers

On Windows, listeners on **3000–3002** were stopped via `netstat` + `Stop-Process` (typical `next dev` ports). If a server was started outside this session, repeat for your port or close the terminal running `npm run dev`.

---

## 6. Known limitations / follow-ups

- **`PATCH /api/institute/current`** is restricted to **manager-like** roles (`institute_manager`, `super_admin`) in the API; `GET` remains available for read-only UI for other roles. Multi–institute managers use **`GET /api/institute/managed`**, the sidebar **`InstituteSwitcher`** (`web/components/dashboard/institute-switcher.tsx`), and **`PATCH`** with `{ "institute_id" }` (preference `users.preferences.current_institute_id`).
- **Super admin web login:** see **[SUPER_ADMIN_LOGIN.md](SUPER_ADMIN_LOGIN.md)** — `super_admins` vs `users` for NextAuth.
- **Exams** — REST API plus **dashboard** list, new, detail, edit, student **take** flow, and a **student attempts** table on exam detail for teachers/managers (see **[EXAMS_SCOPE.md](EXAMS_SCOPE.md)**). Remaining polish: attempt analytics, manual grading for constructed responses, timed enforcement / randomization.
- **Operations UX** — Session edit (`/dashboard/sessions/[id]`) and payments list empty states continue to iterate as needed.
- **Production checks** — Run **`database/scripts/verify_production_rls.sql`** as the app DB role after deploy; optional HTTP smoke: **`web/scripts/smoke-deploy.ts`** (see **[DEPLOYMENT.md](DEPLOYMENT.md)** §0 and **[security_model.md](../database/security_model.md)**).
- **Prisma `db push`** on this schema can hit PostgreSQL default-expression edge cases; SQL-first setup remains the reference — see **[MIGRATIONS.md](MIGRATIONS.md)**.
- **Browser extensions** may log 404s against wrong ports; use the URL Next prints and matching `NEXTAUTH_URL`.

---

## 7. Phase 2 backlog (active) + roadmap ordering

**Shipped in this phase (consolidated):** expanded **`verify_production_rls.sql`** (more tenant tables); **[security_model.md](../database/security_model.md)** links to post-deploy SQL + smoke; **`web/next.config.js`** security headers (incl. CSP + production **COOP**); **Upstash-backed** rate limits on **`POST` NextAuth** and **`POST /api/auth/register`** when env is set ([`web/lib/rate-limit.ts`](../../web/lib/rate-limit.ts)); **Vitest** coverage for **unauthenticated `GET /api/exams`**; Playwright **dashboard → login** redirect; **exam detail** “Student attempts” for staff; **session edit** not-found + header parity with new session; **payments** empty vs filtered empty states; **sessions** list empty CTA.

**Still ahead (priority: reliability → security → product depth):** runbook-only **production RLS verification** on your host, optional **E2E with real login** once CI seed creds exist, **exams** manual grading / richer analytics, **deeper academic flows**, **migrations/onboarding** discipline.

| # | Item | Notes |
|---|------|--------|
| 1 | **Secure `PATCH /api/institute/current`** | ~~Done~~ — `institute_manager` and `super_admin` only. |
| 2 | **Dashboard: create session + record payment** | ~~Done~~ — `/dashboard/sessions/new` (managers + teachers), `/dashboard/payments/new` (managers); `GET /api/institute/students` for payment picker; list/home links. |
| 3 | **Institute switcher** | ~~Done~~ — `InstituteSwitcher` + `GET /api/institute/managed` + `PATCH /api/institute/current`. |
| 4 | **Auth rate limits + security headers** | ~~Done~~ (headers in `next.config.js`; rate limits when Upstash env set). |
| 5 | **Production RLS verification script** | ~~Expanded~~ — `database/scripts/verify_production_rls.sql`; run as app role after deploy. |
| 6 | **Exams dashboard** | ~~Partial~~ — Full CRUD + take + staff attempt list on detail; see **[EXAMS_SCOPE.md](EXAMS_SCOPE.md)** for future polish. |
| 7 | **Documentation** | ~~Partial~~ — Root `README.md`, `docs/README.md`, **`CI_AND_TESTING.md`**, `DEPLOYMENT.md`, `OPERATIONS.md`, `MIGRATIONS.md`, `ONBOARDING.md`, `SUPER_ADMIN_LOGIN.md`. |
| 8 | **CI and tests** | ~~Green on `main`~~ — Web CI: Postgres 16 service, `psql` + `uuid-ossp`, `prisma db push`, Vitest unit + integration, Playwright smoke, `lint`, `tsc`, `build` (see **`CI_AND_TESTING.md`**). |

**Longer-term (not in the table above):** richer onboarding/backfill automation (see **[ONBOARDING.md](ONBOARDING.md)**).

**Shipped in this area:** `lib/logger` + `serializeError`, API route `catch` blocks and `lib/auth` use structured errors (CLI `scripts/test-api.ts` still uses `console` for human output), `prisma/seed.ts` failure path uses `logger`, richer `GET /api/health`, production RLS / DB role guidance in [security_model.md](../database/security_model.md#production-application-database-role-and-rls).

---

*Last updated: 2026-04-11 — Docs: **`CI_AND_TESTING.md`**, `MIGRATIONS.md` (teacher_salaries / `db push`), cross-links in READMEs, `DEPLOYMENT.md` CI section; CI fixes: `psql` uuid, `127.0.0.1` + `sslmode=disable`, Prisma salary columns.*
