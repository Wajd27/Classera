"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { createCourse, listTeachers } from "../model/courses.repository";
import type { TeacherOptionRow } from "../model/courses.types";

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
    teacher_id: z.string().min(1, "Teacher is required").uuid("Invalid teacher ID"),
});

export type NewCourseFormValues = z.infer<typeof schema>;

export function useNewCourseViewModel() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [loading, setLoading] = useState(false);
    const [teachersLoading, setTeachersLoading] = useState(true);
    const [teachers, setTeachers] = useState<TeacherOptionRow[]>([]);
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
            try {
                const { teachers: list, error } = await listTeachers();
                setTeachers(list);
                if (error) {
                    toast.error(error);
                }
            } finally {
                setTeachersLoading(false);
            }
        })();
    }, []);

    const { getValues, setValue } = form;

    /** Drop stale teacher_id (e.g. old user id) if it is not a valid option anymore. */
    useEffect(() => {
        const tid = getValues("teacher_id");
        if (!tid) return;
        if (!teachers.some((t) => t.id === tid)) {
            setValue("teacher_id", "");
        }
    }, [teachers, getValues, setValue]);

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
            body.teacher_id = values.teacher_id;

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
        teachersLoading,
        teachers,
        courseStatus,
        setCourseStatus,
        form,
        setValue,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
