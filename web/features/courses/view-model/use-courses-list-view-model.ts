"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { listCourses, type CoursesListScope } from "../model/courses.repository";
import type { CourseRow } from "../model/courses.types";

function coursesScopeFromUserType(userType?: string | null): CoursesListScope {
    const t = userType ?? "";
    if (t === "institute_manager" || t === "super_admin") {
        return "manager";
    }
    if (t === "teacher") {
        return "teacher";
    }
    return "student";
}

export function useCoursesListViewModel() {
    const { data: session, status } = useSession();
    const scope = coursesScopeFromUserType(session?.user?.user_type);
    const [rows, setRows] = useState<CourseRow[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === "loading") {
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const data = await listCourses(1, 200, scope);
                if (!cancelled) setRows(data);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [scope, status]);

    return {
        rows,
        loading: status === "loading" || loading,
        scope,
        userType: session?.user?.user_type ?? "",
    };
}
