"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
    useNewPaymentViewModel,
    type NewPaymentFormValues,
} from "../view-model/use-new-payment-view-model";

function formatCourseLabel(c: { title: string; code: string | null }) {
    return c.code ? `${c.title} (${c.code})` : c.title;
}

export function NewPaymentView() {
    const {
        sessionLoading,
        studentsLoading,
        studentsError,
        students,
        coursesLoading,
        courses,
        formatStudentLabel,
        form,
        onSubmit,
    } = useNewPaymentViewModel();

    const {
        register,
        watch,
        setValue,
        formState: { errors, isSubmitting },
    } = form;

    const studentId = watch("student_id");
    const paymentMethod = watch("payment_method");
    const paymentStatus = watch("payment_status");
    const courseId = watch("course_id");

    if (sessionLoading) {
        return <p className="text-muted-foreground">Loading…</p>;
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div>
                <Link href="/dashboard/payments" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "mb-2")}>
                    ← Payments
                </Link>
                <h1 className="text-3xl font-bold tracking-tight">Record payment</h1>
                <p className="text-muted-foreground">Add a fee record for a student in your institute</p>
            </div>

            {studentsLoading ? (
                <p className="text-muted-foreground">Loading students…</p>
            ) : studentsError ? (
                <p className="text-sm text-destructive">{studentsError}</p>
            ) : students.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    No active students found. Add student users first.
                </p>
            ) : (
                <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6">
                    <div className="space-y-2">
                        <Label htmlFor="student_id">Student</Label>
                        <select
                            id="student_id"
                            className={cn(
                                "h-9 w-full rounded-lg border border-input bg-background px-2.5 py-1 text-sm outline-none",
                                "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                            )}
                            value={studentId}
                            onChange={(e) => setValue("student_id", e.target.value, { shouldValidate: true })}
                        >
                            <option value="">Select a student</option>
                            {students.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {formatStudentLabel(s)}
                                </option>
                            ))}
                        </select>
                        {errors.student_id && (
                            <p className="text-sm text-destructive">{errors.student_id.message}</p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="amount">Amount</Label>
                            <Input id="amount" type="number" step="0.01" min="0" {...register("amount")} />
                            {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="payment_date">Payment date</Label>
                            <Input id="payment_date" type="date" {...register("payment_date")} />
                            {errors.payment_date && (
                                <p className="text-sm text-destructive">{errors.payment_date.message}</p>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label>Method</Label>
                            <Select
                                value={paymentMethod}
                                onValueChange={(v) =>
                                    setValue("payment_method", v as NewPaymentFormValues["payment_method"])
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">Cash</SelectItem>
                                    <SelectItem value="card">Card</SelectItem>
                                    <SelectItem value="bank_transfer">Bank transfer</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Status</Label>
                            <Select
                                value={paymentStatus}
                                onValueChange={(v) =>
                                    setValue("payment_status", v as NewPaymentFormValues["payment_status"])
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="partial">Partial</SelectItem>
                                    <SelectItem value="paid">Paid</SelectItem>
                                    <SelectItem value="refunded">Refunded</SelectItem>
                                    <SelectItem value="waived">Waived</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Note (optional)</Label>
                        <Input id="description" {...register("description")} placeholder="Invoice / term" />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="course_id_opt">Course (optional)</Label>
                        {coursesLoading ? (
                            <p className="text-xs text-muted-foreground">Loading courses…</p>
                        ) : (
                            <select
                                id="course_id_opt"
                                className={cn(
                                    "h-9 w-full rounded-lg border border-input bg-background px-2.5 py-1 text-sm outline-none",
                                    "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                                )}
                                value={courseId ?? ""}
                                onChange={(e) => setValue("course_id", e.target.value)}
                            >
                                <option value="">— None —</option>
                                {courses.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {formatCourseLabel(c)}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>

                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting ? "Saving…" : "Record payment"}
                    </Button>
                </form>
            )}
        </div>
    );
}
