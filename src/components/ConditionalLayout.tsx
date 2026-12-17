"use client";

import { useEffect, useState, useRef } from "react";
import { onMotionReady } from "@/hooks/useSectionGSAP";
import dynamic from "next/dynamic";
import { usePagePath } from "@/hooks/usePagePath";
import type { PublicSiteSettings } from "@/lib/siteSettings";
import type { SiteContent } from "@/lib/siteContent";
import Header, { type NavCategory } from "@/components/Header";
import WhatsAppButton from "@/components/WhatsAppButton";

const PageMotion = dynamic(() => import("@/components/site/PageMotion"), { ssr: false });

function DeferredPageMotion() {
    const [ready, setReady] = useState(false);

    useEffect(() => onMotionReady(() => setReady(true)), []);

    return ready ? <PageMotion /> : null;
}

/**
 * Conditionally renders the public Header/Footer/WhatsApp for main site routes.
 * Admin routes get none of those - they use their own AdminSidebar layout.
 */
export default function ConditionalLayout({
    children,
    footer,
    initialSettings: siteSettings,
    content,
    navCategories,
}: {
    children: React.ReactNode;
    footer: React.ReactNode;
    initialSettings: PublicSiteSettings;
    content: SiteContent["global"];
    navCategories: NavCategory[];
}) {
    const pathname = usePagePath();
    const isAdmin = pathname?.startsWith("/admin");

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

    const lastPath = useRef(pathname);
    useEffect(() => {
        // Only on a change of page: on the first load the visitor may already have scrolled.
        if (lastPath.current === pathname) return;
        lastPath.current = pathname;
        // Links such as /testimonials#share-review must land on their target.
        if (isAdmin || window.location.hash) {
            return;
        }

        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname, isAdmin]);

    if (isAdmin) {
        return <>{children}</>;
    }

    return (
        <>
            <a
                href="#main"
                className="btn btn-primary fixed left-4 top-4 z-[100] -translate-y-24 focus:translate-y-0"
            >
                Skip to content
            </a>
            <Header settings={siteSettings} content={content} navCategories={navCategories} />
            <main id="main" tabIndex={-1} className="relative overflow-x-clip outline-none">
                {children}
            </main>
            <DeferredPageMotion />
            {footer}
            <WhatsAppButton settings={siteSettings} message={content.whatsappMessage} />
        </>
    );
}
