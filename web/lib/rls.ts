import { Prisma, PrismaClient } from '@prisma/client';
import prisma from './db';

/**
 * Execute a function with RLS context using a transaction to ensure the same connection is used.
 * The callback receives the transaction client which MUST be used for all queries.
 * Uses parameterized set_config calls (safe for untrusted IDs vs string interpolation).
 */
export async function withRLSContext<T>(
    userId: string,
    userType: string,
    callback: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
    return await prisma.$transaction(async (tx) => {
        try {
            await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
            await tx.$executeRaw`SELECT set_config('app.current_user_type', ${userType}, true)`;
            return await callback(tx);
        } catch (error) {
            console.error('RLS Context Error:', error);
            throw error;
        }
    });
}

/**
 * Helper to bypass RLS (use with caution, typically for admin tasks or internal logic)
 */
export const sudoPrisma: PrismaClient = prisma;
