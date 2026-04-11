import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/rls", () => ({
    withRLSContext: vi.fn(),
}));

import { GET as listExams } from "@/app/api/exams/route";
import { GET as getExam } from "@/app/api/exams/[id]/route";
import { getCurrentUser } from "@/lib/session";

describe("GET /api/exams", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await listExams(new Request("http://localhost/api/exams"));
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error?.code).toBe("UNAUTHORIZED");
    });
});

describe("GET /api/exams/[id]", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await getExam(new Request("http://localhost/api/exams/abc"), {
            params: { id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" },
        });
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error?.code).toBe("UNAUTHORIZED");
    });
});
