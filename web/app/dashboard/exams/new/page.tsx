import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { NewExamView } from "@/features/exams/view/new-exam-view";

export default async function NewExamPage() {
    const session = await auth();
    const ut = session?.user?.user_type ?? "";
    if (ut === "student") {
        redirect("/dashboard/exams");
    }
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
                    Loading…
                </div>
            }
        >
            <NewExamView />
        </Suspense>
    );
}
