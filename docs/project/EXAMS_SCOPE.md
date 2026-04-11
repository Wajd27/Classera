# Exams — product scope

**Dashboard UI** for listing, creating, viewing, and editing exams is under `/dashboard/exams` (managers, super admins, teachers). Students see exams only where list/detail APIs allow their institute scope; they cannot create, edit, or delete.

## What exists today

- **HTTP API** under `web/app/api/exams/` — list/create (`GET`/`POST` on `/api/exams`); read/update/delete on `/api/exams/[id]` (`GET`, `PUT`, **`PATCH`** alias of `PUT`, `DELETE`), with tenant scoping consistent with other resources.
- **Dashboard** — `web/app/dashboard/exams/` (list, new, **`/exams/[id]`** detail, **`/exams/[id]/edit`**); optional `course_id` query on list/new for filtering / prefill.
- **Database** — `exams` and related tables per `database/` schema and Prisma.

## Role rules (summary)

- **Create exam (`POST`):** institute manager, super admin, or teacher (tenant-scoped).
- **List/read:** aligned with institute scope.
- **Update/delete (`PUT`/`PATCH`/`DELETE`):** same as create (manager-like or teacher with access to the exam’s institute/course context via RLS and scopes).

## Student attempts (current)

- **API:** `GET`/`POST` `/api/exams/[id]/attempts`; `GET`/`PATCH` `/api/exams/[id]/attempts/[attemptId]` — start attempt, save answers, submit (auto-score for `multiple_choice` / `true_false` only; other types stay `submitted` until manual grading exists).
- **UI:** `/dashboard/exams/[id]/take` — take / continue / submit; students get an **Exams** nav item and actions on exam detail when the exam is `published`.
- **RLS:** `database/policies/rls_policies.sql` includes policies for `exam_questions`, `exam_answers`, and `UPDATE` on `exam_attempts` (apply on the target DB with the rest of the policy bundle).

## Future polish

- Richer attempt **analytics** on exam detail (beyond the staff attempts table); manual grading API for constructed responses; timed enforcement and question randomization aligned with `exams` fields.

*Last updated: 2026-04-11 — staff “Student attempts” table on exam detail for teachers/managers.*
