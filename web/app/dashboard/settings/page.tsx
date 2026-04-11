import { InstituteSettingsView } from "@/features/settings/view/institute-settings-view";
import { auth } from "@/lib/auth";
import { isManagerLike } from "@/lib/teacher-student-scope";

export default async function SettingsPage() {
    const session = await auth();
    const t = session?.user?.user_type ?? "";
    return <InstituteSettingsView readOnly={!isManagerLike(t)} />;
}
