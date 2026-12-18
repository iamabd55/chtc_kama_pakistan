import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import LegalDocument from "@/components/company/LegalDocument";
import { getSiteContent } from "@/lib/supabase/siteContentServer";

export const metadata: Metadata = buildPageMetadata({
    title: "Terms of Service",
    description: "Read the Terms of Service for Al Nasir Motors Pakistan website usage, intellectual property, disclaimers, and governing law.",
    path: "/terms",
    type: "article",
});

export default async function TermsPage() {
    const terms = await getSiteContent("terms");
    return <LegalDocument title={terms.title} text={terms.text} updated={terms.updated} sections={terms.sections} />;
}
