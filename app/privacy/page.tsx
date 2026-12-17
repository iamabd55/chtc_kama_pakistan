import type { Metadata } from "next";
import { absoluteUrl } from "@/lib/seo";
import LegalDocument from "@/components/company/LegalDocument";
import { getSiteContent } from "@/lib/supabase/siteContentServer";

export const metadata: Metadata = {
    title: "Privacy Policy",
    description: "Read how Al Nasir Motors Pakistan collects, uses, protects, and manages your personal information.",
    alternates: {
        canonical: "/privacy",
    },
    openGraph: {
        title: "Privacy Policy | Al Nasir Motors Pakistan",
        description: "Read how Al Nasir Motors Pakistan collects, uses, protects, and manages your personal information.",
        url: "/privacy",
        type: "article",
        images: [
            {
                url: absoluteUrl("/privacy/opengraph-image"),
                width: 1200,
                height: 630,
                alt: "Al Nasir Motors Pakistan Privacy Policy",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Privacy Policy | Al Nasir Motors Pakistan",
        description: "Read how Al Nasir Motors Pakistan collects, uses, protects, and manages your personal information.",
        images: [absoluteUrl("/privacy/opengraph-image")],
    },
};

export default async function PrivacyPage() {
    const privacy = await getSiteContent("privacy");
    return <LegalDocument title={privacy.title} text={privacy.text} updated={privacy.updated} sections={privacy.sections} />;
}
