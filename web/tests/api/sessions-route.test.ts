import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

import { GET } from "@/app/api/sessions/route";
import { getCurrentUser } from "@/lib/session";

describe("GET /api/sessions", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await GET(new Request("http://localhost/api/sessions"));
        expect(res.status).toBe(401);
        const body = await res.json();
        expect(body.error?.code).toBe("UNAUTHORIZED");
    });
});
