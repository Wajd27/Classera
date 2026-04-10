"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { registerInstitute } from "../model/auth.repository";

const registerFormSchema = z.object({
    full_name: z.string().min(2, "Name is required"),
    email: z.string().email(),
    password: z.string().min(8, "At least 8 characters"),
    institute_name: z.string().min(2, "Institute name is required"),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export function useRegisterViewModel() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const form = useForm<RegisterFormValues>({
        resolver: zodResolver(registerFormSchema),
        defaultValues: {
            full_name: "",
            email: "",
            password: "",
            institute_name: "",
        },
    });

    async function onSubmit(values: RegisterFormValues) {
        setLoading(true);
        try {
            const result = await registerInstitute({
                full_name: values.full_name,
                email: values.email,
                password: values.password,
                institute_name: values.institute_name,
            });
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success("Account created. Signing you in…");
            const sign = await signIn("credentials", {
                email: values.email,
                password: values.password,
                redirect: false,
            });
            if (sign?.error) {
                router.push("/login");
                return;
            }
            router.push("/dashboard");
            router.refresh();
        } catch {
            toast.error("Something went wrong");
        } finally {
            setLoading(false);
        }
    }

    return {
        loading,
        form,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
