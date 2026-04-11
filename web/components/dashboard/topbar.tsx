"use client";

import { signOut } from "next-auth/react";
import { Moon, Sun, LogOut, User } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

function initials(name: string | null | undefined, email: string | null | undefined) {
    if (name) {
        const parts = name.trim().split(/\s+/);
        const a = parts[0]?.[0] ?? "";
        const b = parts[1]?.[0] ?? "";
        return (a + b).toUpperCase() || "U";
    }
    return email?.slice(0, 2).toUpperCase() ?? "U";
}

export function DashboardTopbar({
    user,
}: {
    user: {
        name?: string | null;
        email?: string | null;
        full_name?: string | null;
        user_type?: string;
    };
}) {
    const { resolvedTheme, setTheme } = useTheme();
    const displayName = user.full_name ?? user.name ?? user.email ?? "User";

    return (
        <header className="flex h-14 items-center justify-end gap-2 border-b border-border bg-card px-4">
            <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="relative h-9 w-9"
                aria-label="Toggle theme"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
                <Sun className="size-4 dark:hidden" />
                <Moon className="hidden size-4 dark:block" />
            </Button>
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={(triggerProps) => (
                        <Button
                            {...triggerProps}
                            type="button"
                            variant="ghost"
                            size="default"
                            className={cn(
                                "h-9 gap-2 px-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                triggerProps.className
                            )}
                        >
                            <Avatar className="size-8">
                                <AvatarFallback className="text-xs">
                                    {initials(user.full_name ?? user.name, user.email)}
                                </AvatarFallback>
                            </Avatar>
                            <span className="hidden max-w-[140px] truncate text-sm sm:inline">
                                {displayName}
                            </span>
                        </Button>
                    )}
                />
                <DropdownMenuContent align="end" className="w-52">
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">{displayName}</p>
                        <p className="truncate">{user.email}</p>
                        {user.user_type && (
                            <p className="mt-1 capitalize">{user.user_type.replace("_", " ")}</p>
                        )}
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem disabled>
                        <User className="mr-2 size-4" />
                        Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
                        <LogOut className="mr-2 size-4" />
                        Sign out
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </header>
    );
}
