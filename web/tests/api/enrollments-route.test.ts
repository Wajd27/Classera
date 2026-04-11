import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/rls", () => ({
    withRLSContext: vi.fn(),
}));

vi.mock("@/lib/course-enrollment-access", () => ({
    resolveCourseForEnrollmentManagement: vi.fn(),
}));

import { GET } from "@/app/api/courses/[id]/enrollments/route";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";

const managerUser = {
    id: "11111111-1111-1111-1111-111111111111",
    user_type: "institute_manager" as const,
    email: "mgr@test.local",
    name: "Manager",
};

describe("GET /api/courses/[id]/enrollments", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
        vi.mocked(withRLSContext).mockReset();
        vi.mocked(resolveCourseForEnrollmentManagement).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as any);

        const res = await GET(
            new Request("http://localhost/api/courses/cid/enrollments?candidates=1"),
            { params: { id: "cid" } }
        );
        expect(res.status).toBe(401);
    });

    it("returns 400 when candidates=1 is missing", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as any);

        const res = await GET(new Request("http://localhost/api/courses/cid/enrollments"), {
            params: { id: "cid" },
        });
        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error?.code).toBe("BAD_REQUEST");
    });

    it("returns 403 when the user cannot manage enrollments for the course", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as any);
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({} as any)
        );
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue(null);

        const res = await GET(
            new Request("http://localhost/api/courses/cid/enrollments?candidates=1"),
            { params: { id: "cid" } }
        );
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });

    it("returns 200 with candidates when the course is manageable", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as any);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue({
            id: "course-1",
            institute_id: "inst-1",
        });

        const tx = {
            course_enrollments: {
                findMany: vi.fn().mockResolvedValue([{ student_id: "s1" }]),
            },
            students: {
                findMany: vi.fn().mockResolvedValue([
                    {
                        id: "s2",
                        users_students_user_idTousers: {
                            full_name: "Alex",
                            email: "alex@test.local",
                        },
                    },
                ]),
            },
        };

        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) => cb(tx as any));

        const res = await GET(
            new Request("http://localhost/api/courses/course-1/enrollments?candidates=1"),
            { params: { id: "course-1" } }
        );
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(Array.isArray(body.data)).toBe(true);
        expect(body.data).toHaveLength(1);
        expect(body.data[0]).toMatchObject({
            id: "s2",
            full_name: "Alex",
            email: "alex@test.local",
        });
    });
});
