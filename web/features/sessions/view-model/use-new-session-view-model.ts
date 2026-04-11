"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { listCourses, type CoursesListScope } from "@/features/courses/model/courses.repository";
import type { CourseRow } from "@/features/courses/model/courses.types";
import { createSession } from "../model/sessions.repository";

const schema = z
    .object({
        course_id: z.string().uuid("Pick a course"),
        title: z.string().min(3, "Title must be at least 3 characters"),
        description: z.string().optional(),
        start_local: z.string().min(1, "Start date and time required"),
        end_local: z.string().min(1, "End date and time required"),
        status: z.enum(["scheduled", "in_progress", "completed", "cancelled", "postponed"]),
        meeting_link: z.string().optional(),
    })
    .refine(
        (data) => new Date(data.end_local).getTime() > new Date(data.start_local).getTime(),
        { message: "End must be after start", path: ["end_local"] }
    );

export type NewSessionFormValues = z.infer<typeof schema>;

function coursesScopeFromUserType(userType?: string | null): CoursesListScope {
    const t = userType ?? "";
    if (t === "institute_manager" || t === "super_admin") {
        return "manager";
    }
    return "teacher";
}

export function useNewSessionViewModel() {
    const { data: session, status: sessionStatus } = useSession();
    const router = useRouter();
    const [courses, setCourses] = useState<CourseRow[]>([]);
    const [coursesLoading, setCoursesLoading] = useState(true);

    const scope = coursesScopeFromUserType(session?.user?.user_type);

    const form = useForm<NewSessionFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            course_id: "",
            title: "",
            description: "",
            start_local: "",
            end_local: "",
            status: "scheduled",
            meeting_link: "",
        },
    });

    useEffect(() => {
        if (sessionStatus !== "authenticated") {
            return;
        }
        let cancelled = false;
        (async () => {
            setCoursesLoading(true);
            try {
                const rows = await listCourses(1, 200, scope);
                if (!cancelled) {
                    setCourses(rows);
                    if (rows.length === 1) {
                        form.setValue("course_id", rows[0]!.id);
                    }
                }
            } finally {
                if (!cancelled) setCoursesLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [sessionStatus, scope, form.setValue]);

    async function onSubmit(values: NewSessionFormValues) {
        const payload: Record<string, unknown> = {
            course_id: values.course_id,
            title: values.title,
            start_time: new Date(values.start_local).toISOString(),
            end_time: new Date(values.end_local).toISOString(),
            status: values.status,
        };
        if (values.description?.trim()) {
            payload.description = values.description.trim();
        }
        if (values.meeting_link?.trim()) {
            payload.meeting_link = values.meeting_link.trim();
        }

        const result = await createSession(payload);
        if (result.ok) {
            toast.success("Session scheduled");
            router.push("/dashboard/sessions");
            router.refresh();
        } else {
            toast.error(result.message);
        }
    }

    return {
        sessionLoading: sessionStatus === "loading",
        coursesLoading,
        courses,
        noCourses: !coursesLoading && courses.length === 0,
        form,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
