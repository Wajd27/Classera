"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { loginSchema } from "@/lib/validators/auth";
import type { z } from "zod";

export type LoginFormValues = z.infer<typeof loginSchema>;

export function useLoginViewModel() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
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
            if (res?.error) {
                toast.error("Invalid email or password");
                return;
            }
            toast.success("Signed in");
            router.push(callbackUrl);
            router.refresh();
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
