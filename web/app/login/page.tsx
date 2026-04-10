import { Suspense } from "react";
import { LoginView } from "@/features/auth/view/login-view";

export default function LoginPage() {
    return (
        <Suspense
            fallback={<div className="flex min-h-screen items-center justify-center p-4">Loading…</div>}
        >
            <LoginView />
        </Suspense>
    );
}
