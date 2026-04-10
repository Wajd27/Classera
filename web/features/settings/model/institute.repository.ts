import { apiErrorMessage } from "@/features/shared/model/api-error";

export type InstituteSettings = {
    name: string;
    timezone: string;
    locale: string;
    primary_color: string;
    secondary_color: string;
    email: string;
    phone: string;
    logo_url: string;
};

export async function getCurrentInstitute(): Promise<InstituteSettings | null> {
    const res = await fetch("/api/institute/current");
    const json = await res.json();
    const d = json.data;
    if (!d) return null;
    return {
        name: d.name ?? "",
        timezone: d.timezone ?? "UTC",
        locale: d.locale ?? "en",
        primary_color: d.primary_color ?? "",
        secondary_color: d.secondary_color ?? "",
        email: d.email ?? "",
        phone: d.phone ?? "",
        logo_url: d.logo_url ?? "",
    };
}

export async function patchInstitute(values: Record<string, unknown>) {
    const res = await fetch("/api/institute/current", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
    });
    const json = await res.json();
    if (!res.ok) {
        return { ok: false as const, message: apiErrorMessage(json, "Save failed") };
    }
    return { ok: true as const };
}
