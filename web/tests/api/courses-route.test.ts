import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/rls", () => ({
    withRLSContext: vi.fn(),
}));

import { GET, POST } from "@/app/api/courses/route";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { mockTxForInstituteManager } from "./test-utils";

const managerUser = {
    id: "11111111-1111-1111-1111-111111111111",
    user_type: "institute_manager" as const,
    email: "mgr@test.local",
    name: "Manager",
};

describe("GET /api/courses", () => {
    beforeEach(() => {
        vi.mocked(withRLSContext).mockReset();
        vi.mocked(getCurrentUser).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await GET(new Request("http://localhost/api/courses"));
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error?.code).toBe("UNAUTHORIZED");
    });

    it("returns 403 when institute_id is not in caller scope", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as any);
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) => {
            const tx = mockTxForInstituteManager(
                "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
            );
            return cb(tx as any);
        });

        const res = await GET(
            new Request(
                "http://localhost/api/courses?institute_id=bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
            )
        );
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });
});

describe("POST /api/courses", () => {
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
            new Request("http://localhost/api/courses", {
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
