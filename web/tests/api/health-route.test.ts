import { describe, it, expect } from "vitest";

import { GET } from "@/app/api/health/route";

describe("GET /api/health (liveness)", () => {
    it("returns 200 without querying the database", async () => {
        const res = await GET();
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.data?.status).toBe("ok");
        expect(body.data?.checks).toBe("live");
        expect(body.data?.service).toBe("classera-web");
        expect(typeof body.data?.version).toBe("string");
        expect(body.data?.version.length).toBeGreaterThan(0);
        expect(typeof body.data?.timestamp).toBe("string");
    });
});
