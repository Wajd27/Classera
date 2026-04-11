import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect("/login");
    }

    const userType = session.user.user_type ?? "";
    const allowed = new Set([
        "institute_manager",
        "super_admin",
        "teacher",
        "student",
    ]);

    if (!allowed.has(userType)) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-8 text-center">
                <h1 className="text-2xl font-semibold">Dashboard unavailable</h1>
                <p className="max-w-md text-muted-foreground">
                    Your role ({userType.replaceAll("_", " ") || "unknown"}) does not have a dashboard
                    in this app yet. Contact your administrator if you need access.
                </p>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen w-full bg-background">
            <DashboardSidebar userType={userType} />
            <div className="flex min-w-0 flex-1 flex-col">
                <DashboardTopbar user={session.user} />
                <main className="flex-1 overflow-auto p-6">{children}</main>
            </div>
        </div>
    );
}
