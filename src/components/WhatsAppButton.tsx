"use client";

import { useEffect, useState } from "react";
import { usePagePath } from "@/hooks/usePagePath";
import { WhatsApp } from "@/components/site/icons";
import { clsx } from "clsx";
import type { PublicSiteSettings } from "@/lib/siteSettings";

interface WhatsAppButtonProps {
    settings: PublicSiteSettings;
    message: string;
}

export default function WhatsAppButton({ settings, message }: WhatsAppButtonProps) {
    const onHero = usePagePath() === "/";
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 160);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const number = settings.whatsappNumber.replace(/[^\d]/g, "");
    if (!number) return null;

    return (
        <a
            href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className={clsx(
                "fixed bottom-4 right-4 z-40 grid h-12 w-12 place-items-center md:h-12 md:w-12 rounded-full bg-primary text-white shadow-[0_6px_20px_hsl(var(--kama-blue-dark)/0.35)] ring-2 ring-white transition-[scale,opacity,visibility] duration-200 hover:scale-105 active:scale-95",
                // On a phone it would cover the buttons of the home page's first view.
                onHero && !scrolled && "max-lg:invisible max-lg:opacity-0"
            )}
        >
            <WhatsApp className="h-7 w-7" aria-hidden="true" />
        </a>
    );
}
