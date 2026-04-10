import { apiErrorMessage } from "@/features/shared/model/api-error";

export type RegisterInstitutePayload = {
    full_name: string;
    email: string;
    password: string;
    institute_name: string;
};

export type RegisterUserPayload = {
    full_name: string;
    email: string;
    password: string;
    user_type: "student" | "teacher";
    institute_id: string;
};

export async function registerInstitute(payload: RegisterInstitutePayload) {
    const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            full_name: payload.full_name,
            email: payload.email,
            password: payload.password,
            user_type: "institute_manager",
            institute_name: payload.institute_name,
        }),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Registration failed") };
    }
    return { ok: true as const, data: json };
}

export async function registerUserInInstitute(payload: RegisterUserPayload) {
    const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
        return {
            ok: false as const,
            message: apiErrorMessage(json, json?.message ?? "Failed to create user"),
        };
    }
    return { ok: true as const, data: json };
}
