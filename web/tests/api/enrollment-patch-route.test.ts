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

import { PATCH } from "@/app/api/courses/[id]/enrollments/[enrollmentId]/route";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";

const managerUser = {
    id: "11111111-1111-1111-1111-111111111111",
    user_type: "institute_manager" as const,
    email: "mgr@test.local",
    name: "Manager",
};

const courseId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const enrollmentId = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";

describe("PATCH /api/courses/[id]/enrollments/[enrollmentId]", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
        vi.mocked(withRLSContext).mockReset();
        vi.mocked(resolveCourseForEnrollmentManagement).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as never);

        const res = await PATCH(
            new Request("http://localhost/api/courses/x/enrollments/y", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ current_grade: 80 }),
            }),
            { params: { id: courseId, enrollmentId } }
        );
        expect(res.status).toBe(401);
    });

    it("returns 400 when no grade fields are sent", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as never);

        const res = await PATCH(
            new Request("http://localhost/api/courses/x/enrollments/y", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
            }),
            { params: { id: courseId, enrollmentId } }
        );
        expect(res.status).toBe(400);
        const body = await res.json();
        expect(body.error?.code).toBe("VALIDATION_ERROR");
    });

    it("returns 403 when the user cannot manage the course", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as never);
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_enrollments: {
                    findFirst: vi.fn(),
                    update: vi.fn(),
                },
            } as never)
        );
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue(null);

        const res = await PATCH(
            new Request("http://localhost/api/courses/x/enrollments/y", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ current_grade: 70 }),
            }),
            { params: { id: courseId, enrollmentId } }
        );
        expect(res.status).toBe(403);
        const body = await res.json();
        expect(body.error?.code).toBe("FORBIDDEN");
    });

    it("returns 404 when the enrollment is missing", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as never);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue({
            id: courseId,
            institute_id: "inst-1",
        });
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_enrollments: {
                    findFirst: vi.fn().mockResolvedValue(null),
                    update: vi.fn(),
                },
            } as never)
        );

        const res = await PATCH(
            new Request("http://localhost/api/courses/x/enrollments/y", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ final_grade: 91 }),
            }),
            { params: { id: courseId, enrollmentId } }
        );
        expect(res.status).toBe(404);
        const body = await res.json();
        expect(body.error?.code).toBe("NOT_FOUND");
    });

    it("returns 200 and updated enrollment when grades are saved", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(managerUser as never);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue({
            id: courseId,
            institute_id: "inst-1",
        });

        const updatedRow = {
            id: enrollmentId,
            course_id: courseId,
            current_grade: 82,
            final_grade: null,
            letter_grade: "B",
        };

        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_enrollments: {
                    findFirst: vi.fn().mockResolvedValue({ id: enrollmentId }),
                    update: vi.fn().mockResolvedValue(updatedRow),
                },
            } as never)
        );

        const res = await PATCH(
            new Request("http://localhost/api/courses/x/enrollments/y", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    current_grade: 82,
                    letter_grade: "B",
                }),
            }),
            { params: { id: courseId, enrollmentId } }
        );
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.data?.enrollment).toMatchObject({
            id: enrollmentId,
            current_grade: 82,
            letter_grade: "B",
        });
    });
});
