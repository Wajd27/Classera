"use client";

import Link from "next/link";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import { usePaymentsListViewModel } from "../view-model/use-payments-list-view-model";

export function PaymentsListView() {
    const {
        rows,
        loading,
        statusFilter,
        setStatusFilter,
        filtered,
        totalPaid,
        userType,
    } = usePaymentsListViewModel();

    const canRecord =
        userType === "institute_manager" || userType === "super_admin";

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
                    <p className="text-muted-foreground">
                        {userType === "student"
                            ? "Your payment history in this institute"
                            : "Student fee records"}
                    </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:max-w-xs">
                    {canRecord && (
                        <Link
                            href="/dashboard/payments/new"
                            className={cn(buttonVariants({ size: "sm" }), "inline-flex w-full gap-1.5 sm:w-auto")}
                        >
                            <Plus className="size-4" />
                            Record payment
                        </Link>
                    )}
                    <span className="text-sm text-muted-foreground">Payment status</span>
                    <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v ?? "all")}>
                        <SelectTrigger className="w-full">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="partial">Partial</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="refunded">Refunded</SelectItem>
                            <SelectItem value="waived">Waived</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {!loading && rows.length > 0 ? (
                <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
                    <span className="text-muted-foreground">Visible total (paid + partial in filter): </span>
                    <span className="font-semibold tabular-nums">
                        {totalPaid.toFixed(2)} {rows[0]?.currency ?? "USD"}
                    </span>
                </div>
            ) : null}

            <div className="rounded-xl border border-border bg-card">
                {loading ? (
                    <div className="space-y-2 p-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Student</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Method</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="px-6 py-10 text-center text-muted-foreground">
                                        {rows.length === 0 ? (
                                            <>
                                                <p className="text-sm">
                                                    No payments recorded for this institute yet.
                                                </p>
                                                {canRecord ? (
                                                    <Link
                                                        href="/dashboard/payments/new"
                                                        className={cn(
                                                            buttonVariants({ size: "sm" }),
                                                            "mt-4 inline-flex"
                                                        )}
                                                    >
                                                        Record a payment
                                                    </Link>
                                                ) : null}
                                            </>
                                        ) : (
                                            <>
                                                No payments match this filter.{" "}
                                                <button
                                                    type="button"
                                                    className="text-primary underline"
                                                    onClick={() => setStatusFilter("all")}
                                                >
                                                    Show all
                                                </button>
                                                {canRecord ? (
                                                    <>
                                                        {" "}
                                                        or{" "}
                                                        <Link
                                                            href="/dashboard/payments/new"
                                                            className="text-primary underline"
                                                        >
                                                            record a payment
                                                        </Link>
                                                    </>
                                                ) : null}
                                            </>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filtered.map((p) => (
                                    <TableRow key={p.id}>
                                        <TableCell className="font-medium">
                                            {p.students?.users_students_user_idTousers?.full_name ?? "—"}
                                            <div className="text-xs text-muted-foreground">
                                                {p.students?.users_students_user_idTousers?.email}
                                            </div>
                                        </TableCell>
                                        <TableCell className="tabular-nums">
                                            {Number(p.amount).toFixed(2)} {p.currency ?? "USD"}
                                        </TableCell>
                                        <TableCell className="capitalize">{p.payment_method}</TableCell>
                                        <TableCell>{format(new Date(p.payment_date), "PP")}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="capitalize">
                                                {(p.payment_status ?? "pending").replace("_", " ")}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                )}
            </div>
        </div>
    );
}
