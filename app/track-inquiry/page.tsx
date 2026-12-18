import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import TrackInquiryForm from "@/components/inquiries/TrackInquiryForm";
import PageHero from "@/components/site/PageHero";
import { getSiteContent } from "@/lib/supabase/siteContentServer";

interface TrackInquiryPageProps {
    searchParams?: Promise<{
        ref?: string;
    }>;
}

export const metadata: Metadata = buildPageMetadata({
    title: "Track Your Inquiry",
    description: "Check the status of your Al Nasir Motors quote, contact or after-sales inquiry using your reference number.",
    path: "/track-inquiry",
});

export default async function TrackInquiryPage({ searchParams }: TrackInquiryPageProps) {
    const resolved = searchParams ? await searchParams : undefined;
    const initialRef = resolved?.ref?.trim() ?? "";
    const [{ trackInquiry }, { tracking }] = await Promise.all([getSiteContent("pageHeaders"), getSiteContent("messages")]);

    return (
        <>
            <PageHero title={trackInquiry.title} text={trackInquiry.text} />
            <section className="section-sm">
                <div className="container">
                    <TrackInquiryForm copy={tracking} initialRef={initialRef} />
                </div>
            </section>
        </>
    );
}
