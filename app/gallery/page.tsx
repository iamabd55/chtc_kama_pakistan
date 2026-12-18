import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import type { GalleryItem } from "@/lib/supabase/types";
import GalleryClient from "@/components/gallery/GalleryClient";
import PageHero from "@/components/site/PageHero";

export const metadata: Metadata = buildPageMetadata({
    title: "Gallery",
    description: "Photos and videos of Al Nasir Motors commercial vehicles, deliveries, events and facilities in Pakistan.",
    path: "/gallery",
});

export const revalidate = 120;

export default async function GalleryPage() {
    const { gallery } = await getSiteContent("pageHeaders");
    return (
        <>
            <PageHero title={gallery.title} text={gallery.text} />
            <section className="section-sm pt-6 md:pt-8">
                <div className="container">
                    <GalleryLoader />
                </div>
            </section>
        </>
    );
}

async function GalleryLoader() {
    const supabase = createPublicServerClient();
    const { data } = await supabase
        .from("gallery_items")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

    const { emptyGallery } = await getSiteContent("messages");
    return <GalleryClient items={(data as GalleryItem[] | null) ?? []} empty={emptyGallery} />;
}
