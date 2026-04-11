/**
 * Ensures uuid-ossp exists before `prisma db push` (schema defaults use uuid_generate_v4()).
 * GitHub Actions uses `psql` in `.github/workflows/web-ci.yml` (avoids Prisma/tsx flakiness).
 * Run locally when needed: `npx tsx scripts/ci-enable-uuid.ts`
 */
import { PrismaClient } from "@prisma/client";

async function main() {
    const prisma = new PrismaClient();
    try {
        await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
