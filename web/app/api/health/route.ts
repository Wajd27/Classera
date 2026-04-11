import pkg from "../../../package.json";
import { successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

function resolveVersion(): string {
    if (process.env.APP_VERSION) return process.env.APP_VERSION;
    if (process.env.VERCEL_GIT_COMMIT_SHA) {
        return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
    }
    return pkg.version ?? "0.0.0";
}

/** Liveness: process is up; does not check the database (use `/api/health/ready` for that). */
export async function GET() {
    const base = {
        service: "classera-web",
        version: resolveVersion(),
        timestamp: new Date().toISOString(),
    } as const;

    return successResponse({
        ...base,
        status: "ok",
        checks: "live",
    });
}
