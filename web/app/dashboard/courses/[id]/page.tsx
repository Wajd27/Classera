import { Suspense } from "react";
import { CourseDetailView } from "@/features/courses/view/course-detail-view";

export default function CourseDetailPage() {
    return (
        <Suspense
            fallback={
                <p className="text-muted-foreground" aria-busy>
                    Loading…
                </p>
            }
        >
            <CourseDetailView />
        </Suspense>
    );
}
