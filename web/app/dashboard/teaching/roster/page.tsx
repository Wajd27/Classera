import { Suspense } from "react";
import { TeacherRosterView } from "@/features/teaching/view/teacher-roster-view";

export default function TeacherRosterPage() {
    return (
        <Suspense
            fallback={
                <p className="text-muted-foreground" aria-busy>
                    Loading…
                </p>
            }
        >
            <TeacherRosterView />
        </Suspense>
    );
}
