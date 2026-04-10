"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { getCurrentInstitute, patchInstitute } from "../model/institute.repository";

const schema = z.object({
    name: z.string().min(2),
    timezone: z.string().optional(),
    locale: z.string().optional(),
    primary_color: z.string().optional(),
    secondary_color: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().optional(),
    logo_url: z.string().url().optional().or(z.literal("")),
});

export type InstituteSettingsFormValues = z.infer<typeof schema>;

export function useInstituteSettingsViewModel() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const form = useForm<InstituteSettingsFormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: "",
            timezone: "UTC",
            locale: "en",
            primary_color: "",
            secondary_color: "",
            email: "",
            phone: "",
            logo_url: "",
        },
    });

    useEffect(() => {
        (async () => {
            try {
                const d = await getCurrentInstitute();
                if (d) {
                    form.reset(d);
                }
            } catch {
                toast.error("Could not load institute");
            } finally {
                setLoading(false);
            }
        })();
    }, [form]);

    async function onSubmit(values: InstituteSettingsFormValues) {
        setSaving(true);
        try {
            const result = await patchInstitute(values);
            if (!result.ok) {
                toast.error(result.message);
                return;
            }
            toast.success("Settings saved");
        } finally {
            setSaving(false);
        }
    }

    return { loading, saving, form, onSubmit: form.handleSubmit(onSubmit) };
}
