"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Users,
    BookOpen,
    Calendar,
    CreditCard,
    Settings,
    GraduationCap,
    ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { InstituteSwitcher } from "@/components/dashboard/institute-switcher";

const managerLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/users", label: "Users", icon: Users },
    { href: "/dashboard/courses", label: "Courses", icon: BookOpen },
    { href: "/dashboard/exams", label: "Exams", icon: GraduationCap },
    { href: "/dashboard/sessions", label: "Sessions", icon: Calendar },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const teacherLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/courses", label: "My courses", icon: BookOpen },
    { href: "/dashboard/teaching/roster", label: "Class rosters", icon: ClipboardList },
    { href: "/dashboard/exams", label: "Exams", icon: GraduationCap },
    { href: "/dashboard/sessions", label: "Sessions", icon: Calendar },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const studentLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/courses", label: "My courses", icon: BookOpen },
    { href: "/dashboard/exams", label: "Exams", icon: GraduationCap },
    { href: "/dashboard/sessions", label: "Sessions", icon: Calendar },
    { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function linksForUserType(userType: string) {
    if (userType === "institute_manager" || userType === "super_admin") {
        return managerLinks;
    }
    if (userType === "teacher") {
        return teacherLinks;
    }
    if (userType === "student") {
        return studentLinks;
    }
    return managerLinks;
}

export function DashboardSidebar({
    userType,
}: {
    userType: string;
}) {
    const pathname = usePathname();
    const links = linksForUserType(userType);

    return (
        <aside className="flex w-60 flex-col border-r border-border bg-sidebar text-sidebar-foreground">
            <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
                <GraduationCap className="size-7 text-sidebar-primary" />
                <span className="font-semibold tracking-tight">Classera</span>
            </div>
            {(userType === "institute_manager" || userType === "super_admin") && (
                <InstituteSwitcher />
            )}
            <nav className="flex flex-1 flex-col gap-0.5 p-3">
                {links.map(({ href, label, icon: Icon }) => {
                    const active =
                        href === "/dashboard"
                            ? pathname === "/dashboard"
                            : pathname.startsWith(href);
                    return (
                        <Link
                            key={href}
                            href={href}
                            className={cn(
                                "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                                active
                                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                    : "text-sidebar-foreground hover:bg-sidebar-accent/60"
                            )}
                        >
                            <Icon className="size-4 shrink-0" />
                            {label}
                        </Link>
                    );
                })}
            </nav>
        </aside>
    );
}
