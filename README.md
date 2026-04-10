# Classera Educational Platform

Multi-tenant educational platform for managing small educational institutes.

## Project structure

```
Classera/
├── README.md                 # This file (only doc at repo root)
├── docs/                     # All other documentation
│   ├── design/               # UI / design system
│   ├── project/              # Structure, recovery notes
│   ├── archive/              # Milestone / historical notes
│   └── database/             # DB reference (schema notes, API docs, security)
├── web/                      # Next.js app (UI + API routes, Prisma)
├── database/                 # SQL schema, policies, seeds, diagrams
└── scripts/                  # Helper scripts (e.g. git push helpers)
```

## Quick start

### 1. Database

```bash
cd database
psql -U postgres -d classera -f schema/01_core_tables.sql
# … run remaining schema files as in database/README.md
```

### 2. Web app

```bash
cd web
npm install
copy .env.local.example .env.local
# Edit .env.local with your database URL and secrets
npx prisma generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Documentation

| Topic | Location |
|--------|----------|
| Index | [docs/README.md](docs/README.md) |
| Design system | [docs/design/DESIGN_SYSTEM.md](docs/design/DESIGN_SYSTEM.md) |
| Database schema & API reference | [docs/database/](docs/database/) |
| Web app (Next.js) | [web/README.md](web/README.md) |
| Database setup (SQL) | [database/README.md](database/README.md) |

## Features

- PostgreSQL schema with RLS-oriented design
- Multi-tenant institute model
- Next.js 14 (App Router) with Prisma and NextAuth
- Session, course, user, payment, and exam APIs

## Tech stack

- **App**: Next.js 14, React, TypeScript, Tailwind, Prisma, NextAuth
- **Database**: PostgreSQL

## Security

- Row Level Security policies in SQL (see `database/policies/`)
- JWT / session handling via NextAuth (see `web/lib/auth.ts`)

## License

Private — educational platform.
