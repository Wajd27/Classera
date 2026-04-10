import { type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatsCard({
    title,
    value,
    hint,
    icon: Icon,
    className,
}: {
    title: string;
    value: string | number;
    hint?: string;
    icon: LucideIcon;
    className?: string;
}) {
    return (
        <Card className={cn("", className)}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                <Icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold tracking-tight">{value}</div>
                {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
            </CardContent>
        </Card>
    );
}
