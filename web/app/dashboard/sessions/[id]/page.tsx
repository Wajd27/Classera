import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { EditSessionView } from "@/features/sessions/view/edit-session-view";

export default async function EditSessionPage({ params }: { params: { id: string } }) {
    const session = await auth();
    const ut = session?.user?.user_type ?? "";
    if (ut === "student") {
        redirect("/dashboard/sessions");
    }
    return <EditSessionView id={params.id} />;
}
