import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function NewSessionLayout({ children }: { children: React.ReactNode }) {
    const session = await auth();
    const t = session?.user?.user_type ?? "";
    if (t === "student") {
        redirect("/dashboard/sessions");
    }
    return <>{children}</>;
}
