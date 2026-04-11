import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isManagerLike } from "@/lib/teacher-student-scope";

export default async function DashboardPaymentsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const t = session?.user?.user_type ?? "";
    if (t === "teacher") {
        redirect("/dashboard");
    }
    if (!isManagerLike(t) && t !== "student") {
        redirect("/dashboard");
    }
    return <>{children}</>;
}
