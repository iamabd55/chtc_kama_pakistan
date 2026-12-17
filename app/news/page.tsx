import type { Metadata } from "next";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import type { NewsPost } from "@/lib/supabase/types";
import NewsListingClient from "@/components/news/NewsListingClient";
import PageHero from "@/components/site/PageHero";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
    title: "News & Events - Al Nasir Motors Pakistan",
    description: "Latest company news, press releases, product launches, and event coverage from Al Nasir Motors Pakistan.",
    path: "/news",
    type: "article",
    imageAlt: "Al Nasir Motors Pakistan news and events",
});

export default async function NewsPage() {
    const { news } = await getSiteContent("pageHeaders");
    return (
        <>
            <PageHero title={news.title} text={news.text} />
            <section className="section-sm pt-6 md:pt-8">
                <div className="container">
                    <NewsLoader />
                </div>
            </section>
        </>
    );
}

async function NewsLoader() {
    const supabase = createPublicServerClient();
    const { data } = await supabase
        .from("news_posts")
        .select("id, title, slug, content, thumbnail, video_url, category, author, published_at, created_at")
        .eq("status", "published")
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

    const newsItems = (data ?? []) as Array<
        Pick<NewsPost, "id" | "title" | "slug" | "thumbnail" | "video_url" | "category" | "author" | "published_at" | "created_at"> & {
            content: string;
        }
    >;
    return <NewsListingClient items={newsItems} />;
}
