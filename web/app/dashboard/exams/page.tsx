import { Suspense } from "react";
import { ExamsListView } from "@/features/exams/view/exams-list-view";

export default function ExamsPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
                    Loading exams…
                </div>
            }
        >
            <ExamsListView />
        </Suspense>
    );
}
