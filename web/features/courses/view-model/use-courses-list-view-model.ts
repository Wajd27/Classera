"use client";

import { useEffect, useState } from "react";
import { listCourses } from "../model/courses.repository";
import type { CourseRow } from "../model/courses.types";

export function useCoursesListViewModel() {
    const [rows, setRows] = useState<CourseRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const data = await listCourses();
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    return { rows, loading };
}
