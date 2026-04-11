"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validators/auth";
import type { z } from "zod";

export type LoginFormValues = z.infer<typeof loginSchema>;

export function useLoginViewModel() {
    const searchParams = useSearchParams();
    const rawCallback = searchParams.get("callbackUrl") || "/dashboard";
    const callbackUrl =
        rawCallback.startsWith("/") && !rawCallback.startsWith("//") ? rawCallback : "/dashboard";
    const [loading, setLoading] = useState(false);

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: { email: "", password: "" },
    });

    async function onSubmit(values: LoginFormValues) {
        setLoading(true);
        try {
            const res = await signIn("credentials", {
                email: values.email,
                password: values.password,
                redirect: false,
            });
            /** Auth.js v5 returns `{ ok, error, url }`; failed sign-in may omit `error` string. */
            if (!res || res.ok === false) {
                toast.error(
                    res?.error === "CredentialsSignin"
                        ? "Invalid email or password"
                        : (res?.error as string) || "Sign in failed"
                );
                return;
            }
            toast.success("Signed in");
            /** Full navigation so the session cookie is included on the next document request; `router.push` alone can race RSC `auth()`. */
            window.location.assign(callbackUrl);
        } finally {
            setLoading(false);
        }
    }

    return {
        callbackUrl,
        loading,
        form,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
