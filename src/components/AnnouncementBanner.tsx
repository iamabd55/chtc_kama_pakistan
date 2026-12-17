"use client";

import { useEffect, useState } from "react";
import type { PublicSiteSettings } from "@/lib/siteSettings";

/** Shows the announcement from Admin > Site Settings. One message per line; several lines take turns. */
export default function AnnouncementBanner({ settings }: { settings: PublicSiteSettings }) {
    const messages = settings.announcementBannerMessage
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        if (messages.length < 2 || paused) return;
        const timer = setInterval(() => setIndex((current) => current + 1), 6000);
        return () => clearInterval(timer);
    }, [messages.length, paused]);

    if (!settings.announcementBannerEnabled || messages.length === 0) return null;

    const current = index % messages.length;

    return (
        <div
            role="region"
            aria-label="Announcement"
            className="bg-primary text-white"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            <p key={current} className="page-title-in container py-2 text-center wrap-anywhere text-sm font-semibold">
                {messages[current]}
            </p>
        </div>
    );
}
