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
# Optional: npx prisma db pull
```

4. **Dev server**

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

## Project structure

```
web/
├── app/                 # App Router (pages + API routes)
├── components/          # Shared UI (e.g. shadcn)
├── features/            # MVVM-style feature modules (model / view-model / view)
├── lib/                 # Auth, DB, validators, helpers
├── prisma/              # schema.prisma, seed
├── package.json
├── tsconfig.json
└── next.config.js
```

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm start` — production server
- `npm run db:generate` — Prisma client
- `npm run db:studio` — Prisma Studio
- `npm run db:seed` — seed script

## Documentation

Database and API reference: [../docs/database/](../docs/database/)
