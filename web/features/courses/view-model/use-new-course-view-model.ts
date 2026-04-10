"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { createCourse, listTeachers } from "../model/courses.repository";
import type { UserRow } from "@/features/users/model/users.types";

const schema = z.object({
    title: z.string().min(3),
    code: z.string().min(2),
    description: z.string().optional(),
    start_date: z.string().optional(),
    end_date: z.string().optional(),
    status: z.enum([
        "draft",
        "published",
        "in_progress",
        "completed",
        "archived",
        "cancelled",
    ]),
    teacher_id: z.string().optional(),
});

export type NewCourseFormValues = z.infer<typeof schema>;

export function useNewCourseViewModel() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [loading, setLoading] = useState(false);
    const [teachers, setTeachers] = useState<UserRow[]>([]);
    const [courseStatus, setCourseStatus] = useState<NewCourseFormValues["status"]>("draft");

    const form = useForm<NewCourseFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            title: "",
            code: "",
            description: "",
            start_date: "",
            end_date: "",
            status: "draft",
            teacher_id: "",
        },
    });

    useEffect(() => {
        (async () => {
            const list = await listTeachers();
            setTeachers(list);
        })();
    }, []);

    async function onSubmit(values: NewCourseFormValues) {
        const instituteId = session?.user?.institute_id;
        if (!instituteId) {
            toast.error("No institute context");
            return;
        }
        setLoading(true);
        try {
            const body: Record<string, unknown> = {
                title: values.title,
                code: values.code,
                description: values.description || undefined,
                institute_id: instituteId,
                status: values.status,
            };
            if (values.start_date) body.start_date = values.start_date;
            if (values.end_date) body.end_date = values.end_date;
            if (values.teacher_id) body.teacher_id = values.teacher_id;

            const result = await createCourse(body);
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success("Course created");
            router.push(result.courseId ? `/dashboard/courses/${result.courseId}` : "/dashboard/courses");
            router.refresh();
        } finally {
            setLoading(false);
        }
    }

    return {
        sessionLoading: status === "loading",
        loading,
        teachers,
        courseStatus,
        setCourseStatus,
        form,
        setValue: form.setValue,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
