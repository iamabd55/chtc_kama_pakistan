import { getSiteContent } from "@/lib/supabase/siteContentServer";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar, Clock3, Share2, User } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import type { NewsPost } from "@/lib/supabase/types";
import { getStorageUrl } from "@/lib/supabase/storage";
import NewsInquiryForm from "@/components/news/NewsInquiryForm";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 60;

interface PageProps {
    params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    const supabase = createPublicServerClient();
    const { data } = await supabase
        .from("news_posts")
        .select("slug")
        .eq("status", "published");

    return (data ?? [])
        .map((post) => post.slug)
        .filter((slug): slug is string => Boolean(slug))
        .map((slug) => ({ slug }));
}

const formatDate = (value: string | null) =>
    new Date(value ?? Date.now()).toLocaleDateString("en-PK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

const getReadTimeMinutes = (content: string) => {
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 180));
};

const PROMO_TAGS = new Set(["promotion", "promotions", "promo", "offer", "campaign", "discount", "launch"]);

const isInquiryEligiblePost = (post: NewsPost) => {
    if (post.category === "product-launch") return true;
    const tags = (post.tags || []).map((tag) => tag.toLowerCase().trim());
    return tags.some((tag) => PROMO_TAGS.has(tag));
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const supabase = createPublicServerClient();

    const { data } = await supabase
        .from("news_posts")
        .select("title, content, thumbnail")
        .eq("slug", slug)
        .eq("status", "published")
        .single();

    if (!data) return { title: "News Not Found" };

    const summary = (data.content || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 160);

    const title = `${data.title} - News`;
    const description = summary || "Latest update from Al Nasir Motors Pakistan.";

    return buildPageMetadata({
        title,
        description,
        path: `/news/${slug}`,
        type: "article",
        image: data.thumbnail ? getStorageUrl(data.thumbnail) : undefined,
        imageAlt: data.title,
    });
}

export default async function NewsDetailPage({ params }: PageProps) {
    const { slug } = await params;
    const supabase = createPublicServerClient();

    const { data } = await supabase
        .from("news_posts")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .single();

    if (!data) notFound();

    const post = data as NewsPost;
    const showInquiry = isInquiryEligiblePost(post);
    const readTimeMinutes = getReadTimeMinutes(post.content || "");
    const articleUrl = absoluteUrl(`/news/${post.slug}`);
    const whatsappShareLink = `https://wa.me/?text=${encodeURIComponent(`${post.title} ${articleUrl}`)}`;
    const linkedInShareLink = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`;

    const relatedProductData = post.related_product_id
        ? await supabase
            .from("products")
            .select("id, name, slug, is_active, category:categories(slug)")
            .eq("id", post.related_product_id)
            .eq("is_active", true)
            .maybeSingle()
        : { data: null as null };

    const relatedProduct = relatedProductData.data as
        | {
            id: string;
            name: string;
            slug: string;
            category: { slug: string } | Array<{ slug: string }> | null;
        }
        | null;

    const relatedCategorySlug = Array.isArray(relatedProduct?.category)
        ? relatedProduct?.category[0]?.slug
        : relatedProduct?.category?.slug;

    const relatedProductHref =
        relatedCategorySlug && relatedProduct?.slug
            ? `/products/${relatedCategorySlug}/${relatedProduct.slug}`
            : null;

    const { newsInquiry } = await getSiteContent("messages");
    const { data: relatedData } = await supabase
        .from("news_posts")
        .select("id, title, slug, published_at, created_at")
        .eq("status", "published")
        .eq("category", post.category)
        .neq("id", post.id)
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(3);

    const related = (relatedData ?? []) as Pick<NewsPost, "id" | "title" | "slug" | "published_at" | "created_at">[];

    const CATEGORY_LABELS: Record<NewsPost["category"], string> = {
        news: "News",
        event: "Event",
        "product-launch": "Product launch",
        "press-release": "Press release",
    };
    const dateValue = post.published_at ?? post.created_at;

    return (
        <>
            <PageHero
                compact
                title={post.title}
                back={{ href: "/news", label: "Back to news" }}
                meta={
                    <>
                        <span className="tag">{CATEGORY_LABELS[post.category] ?? post.category}</span>
                        <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                            <time dateTime={dateValue}>{formatDate(dateValue)}</time>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <User className="h-4 w-4 text-primary" aria-hidden="true" />
                            {post.author || "Al Nasir Motors Pakistan"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />
                            {readTimeMinutes} min read
                        </span>
                    </>
                }
            />

            <section className="section-sm">
                <div className="container">
                    <div className="mx-auto max-w-4xl">
                        {post.video_url ? (
                            <>
                                {post.thumbnail && <link rel="preload" as="image" href={getStorageUrl(post.thumbnail)} fetchPriority="high" />}
                                <video
                                    src={post.video_url}
                                    poster={post.thumbnail ? getStorageUrl(post.thumbnail) : undefined}
                                    controls
                                    preload="metadata"
                                    playsInline
                                    className="max-h-80 w-full rounded-[8px] bg-ink outline-none"
                                />
                            </>
                        ) : (
                            post.thumbnail && (
                                <div className="relative aspect-video max-h-72 w-full overflow-hidden rounded-[8px] border border-border bg-tint">
                                    <Image
                                        src={getStorageUrl(post.thumbnail)}
                                        alt={post.title}
                                        fill
                                        sizes="min(92vw, 896px)"
                                        fetchPriority="high"
                                        className="object-contain"
                                        preload
                                    />
                                </div>
                            )
                        )}
                    </div>

                    <article className="mx-auto mt-6 max-w-[68ch] whitespace-pre-wrap wrap-anywhere text-base leading-7 text-foreground">
                        {post.content}
                    </article>

                    <div className="mx-auto mt-6 max-w-[68ch] space-y-6">
                        {relatedProductHref && (
                            <div className="flex flex-col gap-4 border-y border-border py-6 sm:flex-row sm:items-center sm:justify-between">
                                <p className="font-semibold">Looking for exact product specs and variants?</p>
                                <Link href={relatedProductHref} prefetch={false} className="btn btn-primary">
                                    View product details
                                    <ArrowRight className="btn-arrow" aria-hidden="true" />
                                </Link>
                            </div>
                        )}

                        {(post.tags || []).length > 0 && (
                            <ul className="flex flex-wrap gap-2" aria-label="Tags">
                                {(post.tags || []).map((tag) => (
                                    <li key={tag}>
                                        <span className="tag">{tag}</span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <p className="inline-flex items-center gap-2 font-semibold">
                                <Share2 className="h-4 w-4 text-primary" aria-hidden="true" />
                                Share this update with your team
                            </p>
                            <div className="flex flex-wrap gap-3">
                                <a href={whatsappShareLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                                    WhatsApp
                                </a>
                                <a href={linkedInShareLink} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                                    LinkedIn
                                </a>
                            </div>
                        </div>
                    </div>

                    {showInquiry && (
                        <div className="panel mx-auto mt-8 max-w-3xl p-4 md:p-6">
                            <h2 className="display title-md">{newsInquiry.title}</h2>
                            <p className="mt-2 text-muted-foreground">
                                {newsInquiry.text}
                            </p>
                            <div className="my-4">
                                <Link href="/find-dealer" prefetch={false} className="link inline-flex min-h-11 items-center gap-1.5">
                                    Find dealers near you
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </Link>
                            </div>
                            <NewsInquiryForm
                                newsTitle={post.title}
                                newsSlug={post.slug}
                                newsCategory={post.category}
                                returnUrl={`/news/${post.slug}`}
                            />
                        </div>
                    )}

                    {related.length > 0 && (
                        <div className="mx-auto mt-8 max-w-4xl">
                            <h2 className="display title-md">Related articles</h2>
                            <ul className="mt-4 divide-y divide-border border-y border-border">
                                {related.map((item) => (
                                    <li key={item.id}>
                                        <Link
                                            href={`/news/${item.slug}`}
                                            prefetch={false}
                                            className="group flex items-center justify-between gap-4 py-4"
                                        >
                                            <span>
                                                <span className="title-sm block group-hover:text-primary">{item.title}</span>
                                                <span className="mt-1 block text-sm text-muted-foreground">
                                                    {formatDate(item.published_at ?? item.created_at)}
                                                </span>
                                            </span>
                                            <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
