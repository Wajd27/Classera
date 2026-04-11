import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ExamEditView } from "@/features/exams/view/exam-edit-view";

export default async function ExamEditPage() {
    const session = await auth();
    const ut = session?.user?.user_type ?? "";
    if (ut === "student") {
        redirect("/dashboard/exams");
    }
    return <ExamEditView />;
}
