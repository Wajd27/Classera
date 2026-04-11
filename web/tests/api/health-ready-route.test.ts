import { describe, it, expect, vi, beforeEach } from "vitest";
import { logger } from "@/lib/logger";

vi.mock("@/lib/db", () => ({
    default: {
        $queryRaw: vi.fn(),
    },
}));

import { GET } from "@/app/api/health/ready/route";
import prisma from "@/lib/db";

describe("GET /api/health/ready", () => {
    beforeEach(() => {
        vi.mocked(prisma.$queryRaw).mockReset();
    });

    it("returns 200 when database is up", async () => {
        vi.mocked(prisma.$queryRaw).mockResolvedValue(undefined);

        const res = await GET();
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.data?.status).toBe("ok");
        expect(body.data?.database).toBe("connected");
        expect(body.data?.checks).toBe("ready");
        expect(body.data?.service).toBe("classera-web");
    });

    it("returns 503 when database check fails", async () => {
        const logSpy = vi.spyOn(logger, "error").mockImplementation(() => undefined);
        try {
            vi.mocked(prisma.$queryRaw).mockRejectedValue(new Error("connection refused"));
            const res = await GET();
            expect(res.status).toBe(503);
            const body = await res.json();
            expect(body.error?.code).toBe("DATABASE_UNAVAILABLE");
        } finally {
            logSpy.mockRestore();
        }
    });
});
