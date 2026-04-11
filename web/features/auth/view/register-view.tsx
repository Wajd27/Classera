"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { GraduationCap } from "lucide-react";
import { useRegisterViewModel } from "../view-model/use-register-view-model";

export function RegisterView() {
    const { loading, form, onSubmit } = useRegisterViewModel();
    const {
        register,
        formState: { errors },
    } = form;

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4">
            <Link href="/" className="mb-8 flex items-center gap-2 text-lg font-semibold">
                <GraduationCap className="size-8 text-primary" />
                Classera
            </Link>
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle>Create your institute</CardTitle>
                    <CardDescription>
                        Register as a manager. We will create your institute and link your account.
                    </CardDescription>
                </CardHeader>
                <form onSubmit={onSubmit}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="institute_name">Institute name</Label>
                            <Input id="institute_name" placeholder="ABC Academy" {...register("institute_name")} />
                            {errors.institute_name && (
                                <p className="text-sm text-destructive">{errors.institute_name.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="full_name">Your full name</Label>
                            <Input id="full_name" {...register("full_name")} />
                            {errors.full_name && (
                                <p className="text-sm text-destructive">{errors.full_name.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" {...register("email")} />
                            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                autoComplete="new-password"
                                {...register("password")}
                            />
                            {errors.password && (
                                <p className="text-sm text-destructive">{errors.password.message}</p>
                            )}
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-3">
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? "Creating…" : "Create account"}
                        </Button>
                        <p className="text-center text-sm text-muted-foreground">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
