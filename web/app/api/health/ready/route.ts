import pkg from "../../../../package.json";
import { errorResponse, successResponse } from "@/lib/api-response";
import prisma from "@/lib/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

function resolveVersion(): string {
    if (process.env.APP_VERSION) return process.env.APP_VERSION;
    if (process.env.VERCEL_GIT_COMMIT_SHA) {
        return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
    }
    return pkg.version ?? "0.0.0";
}

/** Readiness: verifies database connectivity (suitable for uptime checks that need DB). */
export async function GET() {
    const base = {
        service: "classera-web",
        version: resolveVersion(),
        timestamp: new Date().toISOString(),
    } as const;

    try {
        await prisma.$queryRaw`SELECT 1`;
        return successResponse({
            ...base,
            status: "ok",
            database: "connected",
            checks: "ready",
        });
    } catch (e) {
        logger.error("health_db_check_failed", {
            name: (e as Error)?.name,
            message: (e as Error)?.message,
        });
        return errorResponse(
            "DATABASE_UNAVAILABLE",
            "Database connection failed",
            undefined,
            503
        );
    }
}
