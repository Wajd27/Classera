"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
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
import { usePaymentsListViewModel } from "../view-model/use-payments-list-view-model";

export function PaymentsListView() {
    const { rows, loading, statusFilter, setStatusFilter, filtered, totalPaid } =
        usePaymentsListViewModel();

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
                    <p className="text-muted-foreground">Student fee records</p>
                </div>
                <div className="w-full max-w-xs space-y-2">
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

            <div className="rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
                <span className="text-muted-foreground">Visible total (paid + partial in filter): </span>
                <span className="font-semibold tabular-nums">
                    {totalPaid.toFixed(2)} {rows[0]?.currency ?? "USD"}
                </span>
            </div>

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
                                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                                        No payments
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
