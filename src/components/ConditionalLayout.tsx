"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import type { PublicSiteSettings } from "@/lib/siteSettings";
import type { NavProduct } from "@/components/Header";

const Header = dynamic(() => import("@/components/Header"), {
    loading: () => null,
});

const Footer = dynamic(() => import("@/components/Footer"), {
    loading: () => null,
});

const WhatsAppButton = dynamic(() => import("@/components/WhatsAppButton"), {
    loading: () => null,
});

/**
 * Conditionally renders the public Header/Footer/WhatsApp for main site routes.
 * Admin routes get none of those - they use their own AdminSidebar layout.
 */
export default function ConditionalLayout({
    children,
    initialSettings,
    navProducts,
}: {
    children: React.ReactNode;
    initialSettings?: PublicSiteSettings;
    navProducts?: NavProduct[];
}) {
    const pathname = usePathname();
    const isAdmin = pathname?.startsWith("/admin");
    const { data: siteSettings } = useSiteSettings(initialSettings, !isAdmin);

    useEffect(() => {
        if (typeof window === "undefined") return;

        if (!isAdmin) {
            document.documentElement.removeAttribute("data-admin-theme");
        } else {
            const stored = localStorage.getItem("admin-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
            if (stored === "light" || stored === "dark") {
                document.documentElement.setAttribute("data-admin-theme", stored);
            }
        }
    }, [isAdmin]);

    useEffect(() => {
        if (typeof window === "undefined" || isAdmin) {
            return;
        }

        const previous = window.history.scrollRestoration;
        window.history.scrollRestoration = "manual";

        return () => {
            window.history.scrollRestoration = previous;
        };
    }, [isAdmin]);

    useEffect(() => {
        if (isAdmin) {
            return;
        }

        if (typeof window === "undefined") {
            return;
        }

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const raf = window.requestAnimationFrame(() => {
            window.scrollTo({
                top: 0,
                left: 0,
                behavior: prefersReducedMotion ? "auto" : "smooth",
            });
        });

        return () => window.cancelAnimationFrame(raf);
    }, [pathname, isAdmin]);

    if (isAdmin) {
        return <>{children}</>;
    }

    return (
        <>
            <Header settings={siteSettings} navProducts={navProducts} />
            <main className="relative flex-1">
                {children}
            </main>
            <Footer settings={siteSettings} />
            <WhatsAppButton settings={siteSettings} />
        </>
    );
}
