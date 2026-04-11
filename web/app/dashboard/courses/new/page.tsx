import { NewCourseView } from "@/features/courses/view/new-course-view";
import { auth } from "@/lib/auth";
import { isManagerLike } from "@/lib/teacher-student-scope";
import { redirect } from "next/navigation";

export default async function NewCoursePage() {
    const session = await auth();
    const t = session?.user?.user_type ?? "";
    if (!isManagerLike(t)) {
        redirect("/dashboard/courses");
    }
    return <NewCourseView />;
}
