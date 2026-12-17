import type { Metadata } from "next";
import LegalDocument from "@/components/company/LegalDocument";
import { getSiteContent } from "@/lib/supabase/siteContentServer";

export const metadata: Metadata = {
    title: "Terms of Service | Al Nasir Motors Pakistan",
    description: "Read the Terms of Service for Al Nasir Motors Pakistan website usage, intellectual property, disclaimers, and governing law.",
};

export default async function TermsPage() {
    const terms = await getSiteContent("terms");
    return <LegalDocument title={terms.title} text={terms.text} updated={terms.updated} sections={terms.sections} />;
}
