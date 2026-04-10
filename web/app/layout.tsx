import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { cn } from "@/lib/utils";
import { Providers } from "@/components/providers";
import "./globals.css";

/** Single stack for English + Arabic: strong Arabic coverage, SaaS-friendly, readable in dashboards. */
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
    subsets: ["arabic", "latin"],
    variable: "--font-sans",
    weight: ["400", "500", "600", "700"],
    display: "swap",
});

export const metadata: Metadata = {
    title: "Classera - Educational Platform",
    description: "Multi-tenant educational platform for institutes",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning className={ibmPlexSansArabic.variable}>
            <body className="min-h-screen font-sans antialiased">
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
