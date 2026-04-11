import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/rls", () => ({
    withRLSContext: vi.fn(),
}));

import { GET, POST } from "@/app/api/payments/route";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { mockTxForInstituteManager } from "./test-utils";

const managerUser = {
    id: "11111111-1111-1111-1111-111111111111",
    user_type: "institute_manager" as const,
    email: "mgr@test.local",
    name: "Manager",
};

describe("GET /api/payments", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
        vi.mocked(withRLSContext).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await GET(new Request("http://localhost/api/payments"));
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error?.code).toBe("UNAUTHORIZED");
    });

    it("returns 403 for teachers", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue({
            id: "22222222-2222-2222-2222-222222222222",
            user_type: "teacher",
            email: "t@test.local",
            name: "Teacher",
        } as any);

        const res = await GET(new Request("http://localhost/api/payments"));
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });

    it("returns 200 with empty list for institute manager", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as any);
        const base = mockTxForInstituteManager("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
        const tx = {
            ...base,
            student_payments: {
                findMany: vi.fn().mockResolvedValue([]),
                count: vi.fn().mockResolvedValue(0),
            },
        };
        vi.mocked(withRLSContext).mockImplementation(async (_u, _t, cb) => cb(tx as any));

        const res = await GET(new Request("http://localhost/api/payments?page=1&limit=10"));
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.data).toEqual([]);
        expect(body.pagination?.total).toBe(0);
    });
});

describe("POST /api/payments", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
    });

    it("returns 403 when user is not manager-like", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue({
            id: "22222222-2222-2222-2222-222222222222",
            user_type: "teacher",
            email: "t@test.local",
            name: "Teacher",
        } as any);

        const res = await POST(
            new Request("http://localhost/api/payments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
            })
        );
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });
});
