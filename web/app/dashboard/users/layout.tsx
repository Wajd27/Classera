import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { isManagerLike } from "@/lib/teacher-student-scope";

export default async function DashboardUsersLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    const t = session?.user?.user_type ?? "";
    if (!isManagerLike(t)) {
        redirect("/dashboard");
    }
    return <>{children}</>;
}
