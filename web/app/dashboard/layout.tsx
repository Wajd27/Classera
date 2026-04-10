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

    if (userType !== "institute_manager") {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-8 text-center">
                <h1 className="text-2xl font-semibold">Coming soon</h1>
                <p className="max-w-md text-muted-foreground">
                    The dashboard for your role ({userType.replace("_", " ") || "unknown"}) is not
                    available in this MVP. Please sign in as an institute manager to explore the
                    product.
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
