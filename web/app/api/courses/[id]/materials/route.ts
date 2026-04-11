import { getCurrentUser } from "@/lib/session";
import { withRLSContext } from "@/lib/rls";
import type { material_type_enum } from "@prisma/client";
import {
    errorResponse,
    handleAuthError,
    handleDatabaseError,
    successResponse,
} from "@/lib/api-response";
import { resolveCourseForEnrollmentManagement } from "@/lib/course-enrollment-access";
import { logger, serializeError } from "@/lib/logger";
import { put } from "@vercel/blob";
import { materialTypeSchema } from "@/lib/validators/course-material";

export const dynamic = "force-dynamic";

function guessMaterialType(mime: string): material_type_enum {
    const m = mime.toLowerCase();
    if (m.startsWith("video/")) return "video";
    if (m === "application/pdf") return "pdf";
    if (
        m.includes("presentation") ||
        m.includes("powerpoint") ||
        m.endsWith("vnd.openxmlformats-officedocument.presentationml.presentation")
    ) {
        return "slides";
    }
    if (m.startsWith("audio/")) return "audio";
    return "document";
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const courseId = params.id;

        const rows = await withRLSContext(user.id, user.user_type, async (tx) => {
            const course = await tx.courses.findFirst({
                where: { id: courseId },
                select: { id: true },
            });
            if (!course) {
                return null;
            }
            return tx.course_materials.findMany({
                where: { course_id: courseId, is_active: true },
                orderBy: [{ order_index: "asc" }, { created_at: "asc" }],
                include: {
                    users: { select: { full_name: true } },
                },
            });
        });

        if (rows === null) {
            return errorResponse("NOT_FOUND", "Course not found", undefined, 404);
        }

        return successResponse(rows);
    } catch (error) {
        logger.error("course_materials_list_error", serializeError(error));
        return handleDatabaseError(error);
    }
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
    try {
        const user = await getCurrentUser();
        if (!user) {
            return handleAuthError();
        }

        const token = process.env.BLOB_READ_WRITE_TOKEN;
        if (!token?.trim()) {
            return errorResponse(
                "SERVICE_UNAVAILABLE",
                "File uploads are not configured (BLOB_READ_WRITE_TOKEN)",
                undefined,
                503
            );
        }

        const courseId = params.id;
        const form = await req.formData();
        const titleRaw = form.get("title");
        const title = typeof titleRaw === "string" ? titleRaw.trim() : "";
        if (title.length < 1 || title.length > 255) {
            return errorResponse("VALIDATION_ERROR", "title is required (1–255 characters)", undefined, 400);
        }

        const typeRaw = form.get("material_type");

        const file = form.get("file");
        if (!(file instanceof Blob) || file.size === 0) {
            return errorResponse("VALIDATION_ERROR", "file is required", undefined, 400);
        }

        const maxBytes = 50 * 1024 * 1024;
        if (file.size > maxBytes) {
            return errorResponse("VALIDATION_ERROR", "File too large (max 50 MB)", undefined, 400);
        }

        const origName =
            file instanceof File && file.name
                ? file.name.replace(/[^\w.\- ()\[\]]+/g, "_").slice(0, 200)
                : "upload.bin";
        const mime = file.type || "application/octet-stream";

        let materialType: material_type_enum;
        if (typeof typeRaw === "string" && typeRaw.length > 0) {
            const parsed = materialTypeSchema.safeParse(typeRaw);
            if (!parsed.success) {
                return errorResponse("VALIDATION_ERROR", "Invalid material_type", undefined, 400);
            }
            materialType = parsed.data as material_type_enum;
        } else {
            materialType = guessMaterialType(mime);
        }

        const path = `courses/${courseId}/${crypto.randomUUID()}-${origName}`;

        const created = await withRLSContext(user.id, user.user_type, async (tx) => {
            const course = await resolveCourseForEnrollmentManagement(tx, user, courseId);
            if (!course) {
                return { error: "forbidden" as const };
            }

            const uploaded = await put(path, file, {
                access: "public",
                token,
                contentType: mime,
            });

            const row = await tx.course_materials.create({
                data: {
                    course_id: courseId,
                    title,
                    material_type: materialType,
                    file_url: uploaded.url,
                    file_name: origName,
                    file_size_bytes: BigInt(file.size),
                    mime_type: mime,
                    uploaded_by: user.id,
                    order_index: 0,
                },
            });

            return { error: null, material: row };
        });

        if (created.error === "forbidden") {
            return errorResponse(
                "FORBIDDEN",
                "You cannot upload materials for this course",
                undefined,
                403
            );
        }

        return successResponse({ material: created.material }, 201);
    } catch (error) {
        logger.error("course_materials_create_error", serializeError(error));
        return handleDatabaseError(error);
    }
}
