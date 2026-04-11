"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
    enrollStudentInCourse,
    getCourseById,
    listSessionsForCourse,
    patchEnrollmentGrades,
    removeCourseEnrollment,
} from "../model/courses.repository";
import type { CourseDetail, CourseSessionRow } from "../model/courses.types";

export function useCourseDetailViewModel() {
    const params = useParams();
    const id = params.id as string;
    const [course, setCourse] = useState<CourseDetail | null>(null);
    const [sessions, setSessions] = useState<CourseSessionRow[]>([]);
    const [loading, setLoading] = useState(true);

    const reloadCourse = useCallback(async () => {
        const [c, s] = await Promise.all([getCourseById(id), listSessionsForCourse(id)]);
        setCourse(c);
        setSessions(s);
    }, [id]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const [c, s] = await Promise.all([getCourseById(id), listSessionsForCourse(id)]);
                if (!cancelled) {
                    setCourse(c);
                    setSessions(s);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [id]);

    const enrollStudent = useCallback(
        async (studentId: string) => {
            const result = await enrollStudentInCourse(id, studentId);
            if (result.ok) {
                await reloadCourse();
            }
            return result;
        },
        [id, reloadCourse]
    );

    const unenrollStudent = useCallback(
        async (enrollmentId: string) => {
            const result = await removeCourseEnrollment(id, enrollmentId);
            if (result.ok) {
                await reloadCourse();
            }
            return result;
        },
        [id, reloadCourse]
    );

    const saveEnrollmentGrades = useCallback(
        async (
            enrollmentId: string,
            body: {
                current_grade?: number | null;
                final_grade?: number | null;
                letter_grade?: string | null;
            }
        ) => {
            const result = await patchEnrollmentGrades(id, enrollmentId, body);
            if (result.ok) {
                await reloadCourse();
            }
            return result;
        },
        [id, reloadCourse]
    );

    return {
        course,
        sessions,
        loading,
        reloadCourse,
        enrollStudent,
        unenrollStudent,
        saveEnrollmentGrades,
    };
}
