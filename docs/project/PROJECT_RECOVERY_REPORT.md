# Classera Recovery Report

> **Repository note:** The Next.js app previously under `backend/` now lives in `web/`. Mentions of `backend/` below describe that codebase before the rename.

## Purpose

This document reconstructs the current state of the `Classera` project based on:

- the code currently present in the repository
- the database and API documentation in the repo
- the saved design/planning chat you provided

It is meant to answer four questions:

1. What is already implemented?
2. What gaps still exist?
3. What was the intended goal from the saved chat?
4. What should be done next, and what are the pros and cons of each path?

---

## Executive Summary

The project is not just an idea or an empty scaffold. It has already moved through several meaningful stages:

1. Multi-tenant educational platform concept defined
2. Large PostgreSQL schema designed and documented
3. Database SQL files and RLS policies created
4. Prisma introspection completed
5. Next.js backend initialized
6. Authentication and several CRUD API routes implemented

At the same time, the project is not yet product-ready. The main issue is not the absence of code, but a mismatch between:

- the original architecture vision
- the evolved database schema
- the backend validators and route assumptions
- the lack of a real frontend/dashboard layer

The project appears to have stopped in the middle of the backend implementation phase, after the database became substantial but before the application was unified into a complete, shippable SaaS product.

---

## 1. Current Implementation Status

### 1.1 Repository Structure

Current top-level structure:

- `backend/`
- `database/`
- `README.md`
- `SETUP_PHASE1_COMPLETE.md`
- `Data structure.md`

Interpretation:

- `database/` contains the platform data model, setup SQL, policies, docs, and seeds
- `backend/` contains the Next.js backend/API layer, Prisma schema, auth setup, and helper utilities

---

### 1.2 Database: What Is Implemented

The database side is the most complete part of the project.

Implemented in `database/`:

- schema files split into logical modules
- RLS policy SQL files
- setup and reset SQL scripts
- sample seed data
- architecture and API documentation
- session-management-specific extension docs
- Mermaid diagrams for data flow and ER relationships

Main database files:

- `database/schema/01_core_tables.sql`
- `database/schema/02_user_tables.sql`
- `database/schema/03_educational_tables.sql`
- `database/schema/04_assessment_tables.sql`
- `database/schema/05_accounting_tables.sql`
- `database/schema/06_promotional_tables.sql`
- `database/schema/07_indexes.sql`
- `database/schema/08_essential_tables.sql`
- `database/schema/09_session_management.sql`
- `database/policies/rls_policies.sql`
- `database/policies/rls_policies_essential.sql`
- `database/policies/rls_policies_sessions.sql`
- `database/seeds/sample_data.sql`

High-level domains already modeled in the database:

- institutes / subscriptions
- users / managers / teachers / students
- courses / enrollments / materials / assignments
- exams / attempts / answers / certificates
- accounting / payments / salaries / budgets / invoices
- promotional pages / blog / testimonials / contacts / newsletters
- notifications / messaging / attendance / email queue / uploads / system settings
- session management including requirements and preparation tracking

Conclusion:

The database is not a draft anymore. It is a substantial platform schema and appears to have been treated as the core foundation of the product.

---

### 1.3 Prisma: What Is Implemented

Inside `backend/prisma/schema.prisma`, the database has already been introspected into Prisma.

What that means:

- Prisma is connected to the real PostgreSQL schema
- the backend can use typed Prisma models
- the DB design was advanced enough to justify introspection and backend integration

Important observation:

The Prisma schema is large and detailed. This confirms that the project progressed well beyond the original planning-only stage from the saved chat.

---

### 1.4 Backend Platform: What Is Implemented

The backend is a real Next.js 14 app, not just a placeholder repo.

Implemented platform pieces:

- Next.js app structure
- Prisma client setup
- NextAuth credentials-based auth setup
- middleware-based access control entry points
- session helpers
- RLS transaction wrapper
- basic API response utilities
- Zod validators

Core backend files:

- `backend/package.json`
- `backend/lib/db.ts`
- `backend/lib/auth.ts`
- `backend/lib/session.ts`
- `backend/lib/rls.ts`
- `backend/lib/api-response.ts`
- `backend/middleware.ts`

The backend also builds successfully with `npm run build`, which means the project is still structurally healthy enough to resume.

---

### 1.5 API Routes: What Is Implemented

Implemented route files:

- `backend/app/api/health/route.ts`
- `backend/app/api/test-db/route.ts`
- `backend/app/api/auth/[...nextauth]/route.ts`
- `backend/app/api/auth/register/route.ts`
- `backend/app/api/users/route.ts`
- `backend/app/api/users/[id]/route.ts`
- `backend/app/api/user/profile/route.ts`
- `backend/app/api/courses/route.ts`
- `backend/app/api/courses/[id]/route.ts`
- `backend/app/api/exams/route.ts`
- `backend/app/api/exams/[id]/route.ts`
- `backend/app/api/payments/route.ts`
- `backend/app/api/payments/[id]/route.ts`
- `backend/app/api/sessions/route.ts`
- `backend/app/api/sessions/[id]/route.ts`

Implemented route categories:

- health and DB connectivity
- registration and auth handler
- user listing, user detail, profile
- courses CRUD
- exams CRUD
- payments CRUD
- sessions CRUD

Interpretation:

This is enough to call the backend "started and partially implemented", not just scaffolded.

---

### 1.6 Validation Layer: What Is Implemented

Validation files exist for:

- `backend/lib/validators/auth.ts`
- `backend/lib/validators/course.ts`
- `backend/lib/validators/exam.ts`
- `backend/lib/validators/payment.ts`
- `backend/lib/validators/session.ts`

This shows the backend had started to move toward a proper request-contract layer. However, some of these validators no longer match the real schema and are part of the current gap section below.

---

### 1.7 Test/Utility Scripts: What Is Implemented

Implemented helper scripts:

- `backend/scripts/test-api.ts`
- `backend/scripts/test-db-standalone.ts`

These indicate that:

- local backend validation was attempted
- database connectivity troubleshooting happened at some point
- this was being actively exercised, not just generated

---

### 1.8 Frontend/UI: What Is Implemented

Very little actual product UI exists.

Current UI status:

- root page exists as a simple backend status page
- no real login page
- no real register page
- no dashboard pages
- no institute admin UI
- no teacher UI
- no student UI

Conclusion:

The frontend/product layer is still effectively unbuilt.

---

## 2. Reconstructed Goal From The Saved Chat

### 2.1 Core Product Goal

From the saved chat, the intended product was:

- a multi-tenant educational platform for small institutes
- with strict data isolation between institutes
- with multiple user roles
- with operational features for teaching, enrollment, exams, certificates, accounting, marketing, and media/resource management

This implies the intended commercial product was closer to:

- a small-institute ERP/LMS hybrid
- with public marketing pages
- and internal dashboards for institute operations

---

### 2.2 Architecture Goal

The saved chat makes the intended technical direction very clear:

- database-first development
- PostgreSQL as the primary source of truth
- Row-Level Security for tenant isolation
- backend to be built after the DB
- frontend to be built after the backend structure was stable

In other words:

the original plan was to build the project from the inside out:

1. data model first
2. security model second
3. backend logic third
4. frontend/product surfaces last

That is consistent with the current repo.

---

### 2.3 Functional Goal

The saved chat explicitly aimed for:

- institute management
- role-based access
- courses and offerings
- enrollments
- lessons and media
- exams and certificates
- accounting and payroll
- marketing/public pages
- auditability and security
- media quotas
- safe navigation and tenant-aware routing

The current database and docs strongly reflect that original direction.

---

## 3. Gap Analysis

This section compares:

- original goal from the saved chat
- what is documented in the repo
- what is actually implemented in code

---

### 3.1 Gap: Database Vision vs Backend Contract

Status:

- the database is detailed and mature
- the backend validators and route assumptions are less mature

Examples of mismatch:

- auth validator allows `parent` and `institute_admin`, but the Prisma enum only supports `super_admin`, `institute_manager`, `teacher`, `student`
- course validator uses statuses like `active`, while the DB uses `draft`, `published`, `in_progress`, `completed`, `archived`, `cancelled`
- payment validator status values differ from the DB’s real payment status vocabulary
- session validator uses `active`, while the DB uses `in_progress` and `postponed`

Impact:

- the API contract is not fully aligned with the schema
- some route behavior may succeed at validation but fail at persistence
- future development becomes confusing because "source of truth" is unclear

Severity:

High

Reason:

This blocks confident backend work and is the main technical debt to address first.

---

### 3.2 Gap: Auth Model vs Multi-Tenant Goal

Status:

- auth exists
- session helpers exist
- middleware exists
- RLS wrapper exists
- tenant context is not fully completed inside the auth/session model

Observed problem:

- `lib/auth.ts` includes comments indicating institute context still needed clarification
- the app uses user type in the session, but tenant scoping is not fully resolved at the auth/session level

Impact:

- multi-tenant behavior may be incomplete or fragile
- role-aware dashboard routing cannot be finalized cleanly
- RLS may be conceptually present but not consistently powered by session context

Severity:

High

Reason:

Your whole product depends on institute isolation and role-aware flows.

---

### 3.3 Gap: Middleware/UI Assumptions vs Actual Pages

Status:

- middleware expects `/login`, `/register`, and `/dashboard`
- auth points to `/login`
- those pages do not exist

Impact:

- auth flow is incomplete from a user perspective
- role-based UX cannot be tested end-to-end
- the backend has "entry points" but no actual product shell

Severity:

Medium to High

Reason:

This does not invalidate the backend, but it prevents real product usage.

---

### 3.4 Gap: Documentation vs Real Code Coverage

Status:

- the docs describe a broad platform
- the code implements only a subset

Documented but not meaningfully implemented yet:

- institute-level management modules
- teacher workflows beyond basic course/exam CRUD
- student workflows
- assignments flow
- certificate issuance flows
- attendance workflows
- marketing/public public-facing pages
- webhooks/payment integrations
- media upload/storage lifecycle
- dashboards for each user role

Impact:

- the project can feel "bigger than it is" when reading docs
- recovery planning gets harder because some features are only vision/docs, not code

Severity:

Medium

Reason:

This is normal for a paused product, but it must be made explicit before resuming work.

---

### 3.5 Gap: Frontend Product Layer

Status:

- almost completely missing

What is absent:

- admin dashboard
- teacher dashboard
- student dashboard
- real auth pages
- real public institute pages
- operational screens for CRUD workflows

Impact:

- the project cannot be evaluated as a usable product
- selling it in its current form would be difficult unless positioning it as backend/IP only

Severity:

High

Reason:

Even though the database and backend contain value, the product experience is still largely missing.

---

### 3.6 Gap: Original Chat Architecture vs Final Database Shape

Status:

The saved chat proposed one style of schema organization, including concepts like:

- `tenants`
- `roles`
- `institute_users`
- `course_offerings`

The implemented schema evolved into a more detailed and more specialized structure:

- `institutes`
- `users`
- `students`
- `teachers`
- `institute_managers`
- many more domain-specific tables

Impact:

- the current schema is richer than the original draft
- but some backend code still feels like it was written between the "generic draft" and the "final specialized schema"

Severity:

Medium

Reason:

This likely explains why some backend code feels partially aligned and partially outdated.

---

## 4. What Stage The Project Reached Before Stopping

Best reconstruction of the timeline:

1. Product concept and scope were defined
2. Database-first architecture was planned
3. SQL schema and RLS policies were created
4. Database docs and setup docs were written
5. Prisma was connected and introspected
6. Next.js backend was created
7. Auth and several CRUD routes were added
8. Session-management features were expanded at the DB/docs level
9. Backend drift and incomplete UI prevented clean completion
10. Work stopped before frontend/product completion and before backend cleanup

Short version:

You stopped during the backend implementation phase, after a strong database phase and before a coherent product phase.

---

## 5. What Is Closest To Production Today

If we separate the project by maturity:

### Strongest Assets

- database model
- SQL setup scripts
- RLS/security direction
- Prisma introspection
- broad backend shape
- partial CRUD APIs
- written product/domain documentation

### Weakest Areas

- complete auth/session/tenant flow
- validator/schema consistency
- frontend dashboards
- end-to-end role-based navigation
- actual product completeness

---

## 6. Recommended Paths Forward

There are several valid next steps depending on your goal.

---

### Option A: Stabilize The Existing Backend First

#### What this means

Focus only on making the current backend internally consistent before building new product surfaces.

Tasks would include:

- align validators with Prisma schema
- align route field mappings with DB fields
- complete tenant/session resolution in auth
- clean middleware assumptions
- make current route set trustworthy

#### Pros

- lowest-risk technical move
- turns existing code into a stable foundation
- avoids building UI on top of unstable contracts
- fastest way to recover momentum without rewriting everything
- makes later frontend work much easier

#### Cons

- less visually exciting
- product still won’t feel "complete" after this alone
- does not immediately create a sellable UI

#### Best if

- you want the smartest technical restart
- you want to preserve existing work
- you want to reduce confusion before expanding

---

### Option B: Define And Build A Narrow MVP

#### What this means

Choose one role and one business slice, then build only that well.

Strong candidate MVP:

- institute manager dashboard
- manage users
- manage courses
- manage sessions
- manage student payments

#### Pros

- fastest path to something demoable
- easier to evaluate product-market usefulness
- gives the project a concrete shape
- can later expand outward to teacher/student experiences

#### Cons

- if backend inconsistencies are not cleaned first, you risk building on shaky foundations
- some planned features will remain dormant
- may require trimming scope aggressively

#### Best if

- your goal is to revive the product as a business asset
- you need a demo or pilot quickly
- you are comfortable postponing non-core modules

---

### Option C: Re-Scope The Project As A Sellable Backend/Foundation Asset

#### What this means

Package the project as:

- educational SaaS backend starter
- multi-tenant LMS/ERP backend foundation
- database + API architecture asset

instead of trying to finish the full product immediately.

#### Pros

- leverages the strongest part of the repo
- avoids needing full frontend completion immediately
- can be sold or reused as infrastructure/IP
- potentially much less work than finishing a full SaaS

#### Cons

- narrower buyer audience
- lower perceived value than a complete product
- requires documentation cleanup and hardening
- still needs backend consistency work

#### Best if

- your main interest is salvaging value quickly
- you do not want to invest in a big frontend build right now

---

### Option D: Rebuild Around The Database And Keep Only The Good Parts

#### What this means

Treat the database and docs as the true asset, and rebuild the app layer more cleanly.

Possible rebuild choices:

- keep Next.js but rewrite API modules cleanly
- switch to a more dedicated backend stack later if desired
- define a cleaner app shell and routing from scratch

#### Pros

- cleanest architecture long term
- removes drift and inconsistent early backend choices
- may reduce future maintenance complexity

#### Cons

- discards part of the work already done
- slower to show progress
- higher short-term effort
- emotionally harder because it feels like restarting

#### Best if

- you care more about long-term code quality than immediate reuse
- current backend feels too inconsistent to trust
- you want to modernize the project intentionally

---

## 7. Recommended Primary Path

### My Recommendation

Recommended path:

**Option A first, then Option B**

Meaning:

1. Stabilize the current backend
2. Then build a narrow institute-manager MVP on top of it

Why this is the best balance:

- it preserves the work you already did
- it reduces technical risk
- it creates a clean base for UI work
- it gives you the shortest path to a real, demoable product without unnecessary rewriting

This avoids two common mistakes:

- building shiny frontend screens on top of inconsistent backend contracts
- rewriting everything before extracting value from the strong parts you already have

---

## 8. Suggested Concrete Next Steps

### Phase 1: Backend Alignment

Goal:

Make the current backend internally consistent and trustworthy.

Tasks:

- fix all validator enum mismatches
- align route payload fields with Prisma schema
- clarify and implement tenant lookup in auth/session flow
- clean middleware redirects and page assumptions
- ensure protected routes behave consistently

Expected result:

- a stable backend core you can confidently extend

---

### Phase 2: Product Slice Definition

Goal:

Choose a small, clear version of Classera that can actually be completed.

Suggested MVP slice:

- institute manager login
- institute dashboard
- user management
- course management
- session management
- payment tracking

Expected result:

- a coherent and demoable first product surface

---

### Phase 3: Minimal Frontend Shell

Goal:

Create only the pages needed for the MVP.

Pages:

- login
- dashboard
- users
- courses
- sessions
- payments

Expected result:

- real user journeys instead of isolated APIs

---

### Phase 4: Expand Only After MVP Is Real

Only after the MVP is stable, add:

- teacher workflows
- student workflows
- assignments
- certificates
- attendance
- marketing pages
- media management

This keeps scope under control.

---

## 9. Final Assessment

### What you actually have

You have:

- a serious database architecture
- a meaningful amount of backend work
- a clear product vision
- enough assets to revive the project without starting from zero

### What you do not yet have

You do not yet have:

- a coherent end-to-end product
- complete tenant-aware auth flow
- aligned backend contracts
- usable dashboards and frontend UX

### Practical conclusion

This project is best described as:

**an advanced database-first educational SaaS foundation with a partially implemented backend and an unfinished product layer**

That is a much better position than "abandoned prototype", but it still requires focused narrowing and cleanup to become something sellable or launchable.

---

## 10. Recommendation In One Sentence

Do not restart from scratch yet.

First stabilize the existing backend against the real database schema, then build a narrow institute-manager MVP that turns the current architecture into a usable product.

