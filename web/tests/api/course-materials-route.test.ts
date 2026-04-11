import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/session", () => ({
    getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/rls", () => ({
    withRLSContext: vi.fn(),
}));

vi.mock("@/lib/course-enrollment-access", () => ({
    resolveCourseForEnrollmentManagement: vi.fn(),
}));

vi.mock("@vercel/blob", () => ({
    put: vi.fn(),
    del: vi.fn(),
}));

import { GET, POST } from "@/app/api/courses/[id]/materials/route";
import { DELETE } from "@/app/api/courses/[id]/materials/[materialId]/route";
import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";
import { put, del } from "@vercel/blob";

const teacherUser = {
    id: "22222222-2222-2222-2222-222222222222",
    user_type: "teacher" as const,
    email: "t@test.local",
    name: "Teacher",
};

const courseId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const materialId = "cccccccc-cccc-cccc-cccc-cccccccccccc";

describe("GET /api/courses/[id]/materials", () => {
    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
        vi.mocked(withRLSContext).mockReset();
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as never);

        const res = await GET(new Request(`http://localhost/api/courses/${courseId}/materials`), {
            params: { id: courseId },
        });
        expect(res.status).toBe(401);
    });

    it("returns 404 when the course is not visible", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                courses: {
                    findFirst: vi.fn().mockResolvedValue(null),
                },
                course_materials: { findMany: vi.fn() },
            } as never)
        );

        const res = await GET(new Request(`http://localhost/api/courses/${courseId}/materials`), {
            params: { id: courseId },
        });
        expect(res.status).toBe(404);
        const body = await res.json();
        expect(body.error?.code).toBe("NOT_FOUND");
    });

    it("returns 200 with a materials list", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);
        const rows = [
            {
                id: materialId,
                title: "Syllabus",
                file_url: "https://blob.example/f",
                material_type: "pdf",
            },
        ];
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                courses: {
                    findFirst: vi.fn().mockResolvedValue({ id: courseId }),
                },
                course_materials: {
                    findMany: vi.fn().mockResolvedValue(rows),
                },
            } as never)
        );

        const res = await GET(new Request(`http://localhost/api/courses/${courseId}/materials`), {
            params: { id: courseId },
        });
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body.data).toEqual(rows);
    });
});

describe("POST /api/courses/[id]/materials", () => {
    const prevToken = process.env.BLOB_READ_WRITE_TOKEN;

    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
        vi.mocked(withRLSContext).mockReset();
        vi.mocked(resolveCourseForEnrollmentManagement).mockReset();
        vi.mocked(put).mockReset();
        process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token";
    });

    afterEach(() => {
        if (prevToken === undefined) {
            delete process.env.BLOB_READ_WRITE_TOKEN;
        } else {
            process.env.BLOB_READ_WRITE_TOKEN = prevToken;
        }
    });

    it("returns 503 when BLOB_READ_WRITE_TOKEN is not set", async () => {
        delete process.env.BLOB_READ_WRITE_TOKEN;
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);

        const form = new FormData();
        form.set("title", "Doc");
        form.set("file", new File(["hi"], "a.pdf", { type: "application/pdf" }));

        const res = await POST(
            new Request(`http://localhost/api/courses/${courseId}/materials`, {
                method: "POST",
                body: form,
            }),
            { params: { id: courseId } }
        );
        expect(res.status).toBe(503);
        const body = await res.json();
        expect(body.error?.code).toBe("SERVICE_UNAVAILABLE");
    });

    it("returns 400 when title is missing", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);

        const form = new FormData();
        form.set("title", "  ");
        form.set("file", new File(["hi"], "a.pdf", { type: "application/pdf" }));

        const res = await POST(
            new Request(`http://localhost/api/courses/${courseId}/materials`, {
                method: "POST",
                body: form,
            }),
            { params: { id: courseId } }
        );
        expect(res.status).toBe(400);
    });

    it("returns 403 when the user cannot manage the course", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue(null);
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_materials: { create: vi.fn() },
            } as never)
        );

        const form = new FormData();
        form.set("title", "Week 1");
        form.set("file", new File(["hi"], "a.pdf", { type: "application/pdf" }));

        const res = await POST(
            new Request(`http://localhost/api/courses/${courseId}/materials`, {
                method: "POST",
                body: form,
            }),
            { params: { id: courseId } }
        );
        expect(res.status).toBe(403);
    });

    it("returns 201 when upload succeeds", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue({
            id: courseId,
            institute_id: "inst-1",
        });
        vi.mocked(put).mockResolvedValue({ url: "https://blob.store/x" } as never);

        const created = {
            id: materialId,
            title: "Week 1",
            file_url: "https://blob.store/x",
            course_id: courseId,
        };

        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_materials: {
                    create: vi.fn().mockResolvedValue(created),
                },
            } as never)
        );

        const form = new FormData();
        form.set("title", "Week 1");
        form.set("file", new File(["hi"], "a.pdf", { type: "application/pdf" }));

        const res = await POST(
            new Request(`http://localhost/api/courses/${courseId}/materials`, {
                method: "POST",
                body: form,
            }),
            { params: { id: courseId } }
        );
        expect(res.status).toBe(201);
        const body = await res.json();
        expect(body.data?.material?.id).toBe(materialId);
        expect(put).toHaveBeenCalled();
    });
});

describe("DELETE /api/courses/[id]/materials/[materialId]", () => {
    const prevToken = process.env.BLOB_READ_WRITE_TOKEN;

    beforeEach(() => {
        vi.mocked(getCurrentUser).mockReset();
        vi.mocked(withRLSContext).mockReset();
        vi.mocked(resolveCourseForEnrollmentManagement).mockReset();
        vi.mocked(del).mockReset();
        process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token";
    });

    afterEach(() => {
        if (prevToken === undefined) {
            delete process.env.BLOB_READ_WRITE_TOKEN;
        } else {
            process.env.BLOB_READ_WRITE_TOKEN = prevToken;
        }
    });

    it("returns 401 when unauthenticated", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(null as never);

        const res = await DELETE(
            new Request(`http://localhost/api/courses/${courseId}/materials/${materialId}`),
            { params: { id: courseId, materialId } }
        );
        expect(res.status).toBe(401);
    });

    it("returns 404 when the material is missing", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue({
            id: courseId,
            institute_id: "inst-1",
        });
        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_materials: {
                    findFirst: vi.fn().mockResolvedValue(null),
                    delete: vi.fn(),
                },
            } as never)
        );

        const res = await DELETE(
            new Request(`http://localhost/api/courses/${courseId}/materials/${materialId}`),
            { params: { id: courseId, materialId } }
        );
        expect(res.status).toBe(404);
    });

    it("returns 200 when delete succeeds", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(teacherUser as never);
        vi.mocked(resolveCourseForEnrollmentManagement).mockResolvedValue({
            id: courseId,
            institute_id: "inst-1",
        });
        vi.mocked(del).mockResolvedValue(undefined as never);

        vi.mocked(withRLSContext).mockImplementation(async (_uid, _ut, cb) =>
            cb({
                course_materials: {
                    findFirst: vi.fn().mockResolvedValue({
                        id: materialId,
                        course_id: courseId,
                        file_url: "https://blob.store/file",
                    }),
                    delete: vi.fn().mockResolvedValue({}),
                },
            } as never)
        );

        const res = await DELETE(
            new Request(`http://localhost/api/courses/${courseId}/materials/${materialId}`),
            { params: { id: courseId, materialId } }
        );
        expect(res.status).toBe(200);
        expect(del).toHaveBeenCalled();
    });
});
