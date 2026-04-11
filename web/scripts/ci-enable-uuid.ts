/**
 * Ensures uuid-ossp exists before `prisma db push` (schema defaults use uuid_generate_v4()).
 * Run in CI only; local databases often already have the extension.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
await prisma.$disconnect();
