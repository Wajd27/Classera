import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GraduationCap } from "lucide-react";

export function LandingView() {
    return (
        <div className="flex min-h-screen flex-col bg-background">
            <header className="border-b border-border px-6 py-4">
                <div className="mx-auto flex max-w-5xl items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <GraduationCap className="size-8 text-primary" />
                        Classera
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link href="/api/health" className={cn(buttonVariants({ variant: "ghost" }))}>
                            API health
                        </Link>
                        <Link href="/login" className={cn(buttonVariants({ variant: "outline" }))}>
                            Sign in
                        </Link>
                        <Link href="/register" className={cn(buttonVariants())}>
                            Get started
                        </Link>
                    </div>
                </div>
            </header>
            <main className="mx-auto flex max-w-5xl flex-1 flex-col justify-center px-6 py-16">
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                    Run your institute in one place
                </h1>
                <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
                    Courses, sessions, users, and payments — built for small institutes with strict tenant
                    isolation and role-based access.
                </p>
                <div className="mt-10 flex flex-wrap gap-3">
                    <Link href="/register" className={cn(buttonVariants({ size: "lg" }))}>
                        Create institute
                    </Link>
                    <Link
                        href="/login"
                        className={cn(buttonVariants({ size: "lg", variant: "outline" }))}
                    >
                        Manager login
                    </Link>
                </div>
            </main>
        </div>
    );
}
