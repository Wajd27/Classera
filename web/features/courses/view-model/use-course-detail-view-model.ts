"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getCourseById, listSessionsForCourse } from "../model/courses.repository";
import type { CourseDetail, CourseSessionRow } from "../model/courses.types";

export function useCourseDetailViewModel() {
    const params = useParams();
    const id = params.id as string;
    const [course, setCourse] = useState<CourseDetail | null>(null);
    const [sessions, setSessions] = useState<CourseSessionRow[]>([]);
    const [loading, setLoading] = useState(true);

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

    return { course, sessions, loading };
}
