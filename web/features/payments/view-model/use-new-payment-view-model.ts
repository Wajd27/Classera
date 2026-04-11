"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { listCourses } from "@/features/courses/model/courses.repository";
import type { CourseRow } from "@/features/courses/model/courses.types";
import { createPayment, listInstituteStudents, type StudentOptionRow } from "../model/payments.repository";

const schema = z.object({
    student_id: z.string().uuid("Select a student"),
    amount: z.coerce.number().min(0, "Amount cannot be negative"),
    payment_date: z.string().min(1, "Date required"),
    payment_method: z.enum(["cash", "card", "bank_transfer"]),
    payment_status: z.enum(["pending", "partial", "paid", "refunded", "waived"]),
    description: z.string().optional(),
    course_id: z.string().optional(),
});

export type NewPaymentFormValues = z.infer<typeof schema>;

function formatStudentLabel(s: StudentOptionRow) {
    return s.email ? `${s.full_name} (${s.email})` : s.full_name;
}

export function useNewPaymentViewModel() {
    const { status: sessionStatus } = useSession();
    const router = useRouter();
    const [students, setStudents] = useState<StudentOptionRow[]>([]);
    const [studentsError, setStudentsError] = useState<string | null>(null);
    const [studentsLoading, setStudentsLoading] = useState(true);
    const [courses, setCourses] = useState<CourseRow[]>([]);
    const [coursesLoading, setCoursesLoading] = useState(true);

    const form = useForm<NewPaymentFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            student_id: "",
            amount: 0,
            payment_date: new Date().toISOString().slice(0, 10),
            payment_method: "cash",
            payment_status: "paid",
            description: "",
            course_id: "",
        },
    });

    useEffect(() => {
        if (sessionStatus !== "authenticated") {
            return;
        }
        let cancelled = false;
        (async () => {
            setStudentsLoading(true);
            const { students: rows, error } = await listInstituteStudents();
            if (!cancelled) {
                setStudents(rows);
                setStudentsError(error);
                if (rows.length === 1) {
                    form.setValue("student_id", rows[0]!.id);
                }
                setStudentsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [sessionStatus, form.setValue]);

    useEffect(() => {
        if (sessionStatus !== "authenticated") {
            return;
        }
        let cancelled = false;
        (async () => {
            setCoursesLoading(true);
            try {
                const rows = await listCourses(1, 200, "manager");
                if (!cancelled) setCourses(rows);
            } finally {
                if (!cancelled) setCoursesLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [sessionStatus]);

    async function onSubmit(values: NewPaymentFormValues) {
        const payment_date = new Date(`${values.payment_date}T12:00:00`).toISOString();
        const payload: Record<string, unknown> = {
            student_id: values.student_id,
            amount: values.amount,
            payment_date,
            payment_method: values.payment_method,
            payment_status: values.payment_status,
        };
        if (values.description?.trim()) {
            payload.description = values.description.trim();
        }
        if (values.course_id?.trim()) {
            payload.course_id = values.course_id.trim();
        }

        const result = await createPayment(payload);
        if (result.ok) {
            toast.success("Payment recorded");
            router.push("/dashboard/payments");
            router.refresh();
        } else {
            toast.error(result.message);
        }
    }

    return {
        sessionLoading: sessionStatus === "loading",
        studentsLoading,
        studentsError,
        students,
        coursesLoading,
        courses,
        formatStudentLabel,
        form,
        onSubmit: form.handleSubmit(onSubmit),
    };
}
