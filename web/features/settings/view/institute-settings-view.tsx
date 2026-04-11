"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useInstituteSettingsViewModel } from "../view-model/use-institute-settings-view-model";

export function InstituteSettingsView({ readOnly = false }: { readOnly?: boolean }) {
    const { loading, saving, form, onSubmit } = useInstituteSettingsViewModel();

    if (loading) {
        return <p className="text-muted-foreground">Loading institute…</p>;
    }

    return (
        <div className="mx-auto max-w-lg space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Institute settings</h1>
                <p className="text-muted-foreground">
                    {readOnly
                        ? "View-only: only institute managers can change these details"
                        : "Branding and contact visible in your tenant"}
                </p>
            </div>
            <form
                onSubmit={readOnly ? (e) => e.preventDefault() : onSubmit}
                className="space-y-4 rounded-xl border border-border bg-card p-6"
            >
                <div className="space-y-2">
                    <Label htmlFor="name">Institute name</Label>
                    <Input id="name" disabled={readOnly} {...form.register("name")} />
                    {form.formState.errors.name && (
                        <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
                    )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="timezone">Timezone</Label>
                        <Input id="timezone" disabled={readOnly} {...form.register("timezone")} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="locale">Locale</Label>
                        <Input id="locale" disabled={readOnly} {...form.register("locale")} placeholder="en" />
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="primary_color">Primary color</Label>
                        <Input
                            id="primary_color"
                            disabled={readOnly}
                            {...form.register("primary_color")}
                            placeholder="#1976d2"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="secondary_color">Secondary color</Label>
                        <Input id="secondary_color" disabled={readOnly} {...form.register("secondary_color")} />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Contact email</Label>
                    <Input id="email" type="email" disabled={readOnly} {...form.register("email")} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" disabled={readOnly} {...form.register("phone")} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="logo_url">Logo URL</Label>
                    <Input
                        id="logo_url"
                        disabled={readOnly}
                        {...form.register("logo_url")}
                        placeholder="https://..."
                    />
                </div>
                {!readOnly && (
                    <Button type="submit" disabled={saving}>
                        {saving ? "Saving…" : "Save changes"}
                    </Button>
                )}
            </form>
        </div>
    );
}
