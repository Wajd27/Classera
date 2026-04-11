import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

import { GET } from "@/app/api/users/route";
import { getCurrentUser } from "@/lib/session";

describe("GET /api/users", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await GET(new Request("http://localhost/api/users"));
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error?.code).toBe("UNAUTHORIZED");
    });

    it("returns 403 for teachers", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue({
            id: "33333333-3333-3333-3333-333333333333",
            user_type: "teacher",
            email: "t2@test.local",
            name: "Teacher",
        } as any);

        const res = await GET(new Request("http://localhost/api/users"));
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });

    it("returns 403 for students", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue({
            id: "44444444-4444-4444-4444-444444444444",
            user_type: "student",
            email: "s@test.local",
            name: "Student",
        } as any);

        const res = await GET(new Request("http://localhost/api/users"));
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });
});
