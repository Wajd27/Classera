"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { registerUserInInstitute } from "@/features/auth/model/auth.repository";

const schema = z.object({
    full_name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    user_type: z.enum(["student", "teacher"]),
});

export type NewUserFormValues = z.infer<typeof schema>;

export function useNewUserViewModel() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [loading, setLoading] = useState(false);
    const [role, setRole] = useState<"student" | "teacher">("student");

    const form = useForm<NewUserFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            full_name: "",
            email: "",
            password: "",
            user_type: "student",
        },
    });

    async function onSubmit(values: NewUserFormValues) {
        const instituteId = session?.user?.institute_id;
        if (!instituteId) {
            toast.error("No institute context");
            return;
        }
        setLoading(true);
        try {
            const result = await registerUserInInstitute({
                full_name: values.full_name,
                email: values.email,
                password: values.password,
                user_type: values.user_type,
                institute_id: instituteId,
            });
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success("User created");
            router.push("/dashboard/users");
            router.refresh();
        } finally {
            setLoading(false);
        }
    }

    return {
        sessionLoading: status === "loading",
        loading,
        role,
        setRole,
        form,
        setValue: form.setValue,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
