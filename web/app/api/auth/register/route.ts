import { prisma } from "@/lib/db";
import { registerSchema } from "@/lib/validators/auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
    errorResponse,
    handleValidationError,
    successResponse,
} from "@/lib/api-response";
import { logger, serializeError } from "@/lib/logger";
import { limitRegister } from "@/lib/rate-limit";

export const dynamic = 'force-dynamic'

function slugifyName(name: string): string {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);
}

export async function POST(req: Request) {
    try {
        const regRl = await limitRegister(req.headers);
        if (regRl.limited) {
            return NextResponse.json(
                {
                    error: {
                        code: "TOO_MANY_REQUESTS",
                        message: "Too many registration attempts. Try again later.",
                    },
                },
                {
                    status: 429,
                    headers: { "Retry-After": String(regRl.retryAfterSec) },
                }
            );
        }

        const body = await req.json();
        const parsed = await registerSchema.parseAsync(body);
        const {
            email,
            password,
            full_name,
            user_type,
            institute_id,
            institute_name,
            institute_slug,
        } = parsed;

        const existingUser = await prisma.users.findUnique({
            where: { email },
        });

        if (existingUser) {
            return errorResponse(
                "DUPLICATE_ERROR",
                "User with this email already exists",
                undefined,
                409
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
            let targetInstituteId: string | null = institute_id ?? null;

            if (user_type === "institute_manager" && institute_name && !institute_id) {
                const base =
                    institute_slug?.toLowerCase() || slugifyName(institute_name) || "institute";
                let slug = base;
                let n = 0;
                while (
                    await tx.institutes.findUnique({ where: { slug } })
                ) {
                    n += 1;
                    slug = `${base}-${n}`;
                }
                const inst = await tx.institutes.create({
                    data: {
                        name: institute_name,
                        slug,
                        is_active: true,
                    },
                });
                targetInstituteId = inst.id;
            }

            const user = await tx.users.create({
                data: {
                    email,
                    password_hash: hashedPassword,
                    full_name,
                    user_type: user_type as "super_admin" | "institute_manager" | "teacher" | "student",
                    is_active: true,
                },
            });

            if (targetInstituteId) {
                if (user_type === "student") {
                    await tx.students.create({
                        data: {
                            user_id: user.id,
                            institute_id: targetInstituteId,
                            is_active: true,
                        },
                    });
                } else if (user_type === "teacher") {
                    await tx.teachers.create({
                        data: {
                            user_id: user.id,
                            institute_id: targetInstituteId,
                            hire_date: new Date(),
                            is_active: true,
                        },
                    });
                } else if (user_type === "institute_manager") {
                    await tx.institute_managers.create({
                        data: {
                            user_id: user.id,
                            institute_id: targetInstituteId,
                            is_primary: true,
                            is_active: true,
                        },
                    });
                }
            }

            return { user, institute_id: targetInstituteId };
        });

        return successResponse(
            {
                message: "User registered successfully",
                user: {
                    id: result.user.id,
                    email: result.user.email,
                    full_name: result.user.full_name,
                    user_type: result.user.user_type,
                },
                institute_id: result.institute_id,
            },
            201
        );
    } catch (error) {
        if (error instanceof z.ZodError) {
            return handleValidationError(error);
        }

        logger.error("registration_error", serializeError(error));
        return errorResponse(
            "INTERNAL_ERROR",
            "Internal server error",
            undefined,
            500
        );
    }
}
