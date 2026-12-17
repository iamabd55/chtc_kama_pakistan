"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, WhatsApp, Play, Search } from "@/components/site/icons";
import { getStorageUrl } from "@/lib/supabase/storage";
import { SITE_URL } from "@/lib/seo";

type NewsCategory = "news" | "event" | "product-launch" | "press-release";

type NewsItem = {
    id: string;
    title: string;
    slug: string;
    content: string;
    thumbnail: string;
    video_url?: string | null;
    category: NewsCategory;
    author: string;
    published_at: string | null;
    created_at: string;
};

type NewsListingClientProps = {
    items: NewsItem[];
};

const NEWS_CATEGORIES = ["all", "news", "event", "product-launch", "press-release"] as const;
const LOAD_BATCH_SIZE = 6;

const CATEGORY_LABELS: Record<(typeof NEWS_CATEGORIES)[number], string> = {
    all: "All",
    news: "News",
    event: "Events",
    "product-launch": "Product launches",
    "press-release": "Press releases",
};

const formatDate = (value: string | null) =>
    new Date(value ?? Date.now()).toLocaleDateString("en-PK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

const excerpt = (content: string, max = 170) => {
    const compact = (content || "").replace(/\s+/g, " ").trim();
    if (!compact) return "Read full details in this update.";
    return compact.length > max ? `${compact.slice(0, max)}...` : compact;
};

const getShareUrl = (slug: string) => `${SITE_URL}/news/${slug}`;

/** Cloudinary frame for video posts that have no cover image. */
function cloudinaryVideoThumbnail(videoUrl: string, width: number, height: number): string {
    return videoUrl
        .replace("/video/upload/", `/video/upload/f_auto,q_auto,c_fill,w_${width},h_${height},so_0/`)
        .replace(/\.(mp4|mov|webm|avi)$/i, ".jpg");
}

// At 16:9 the 18rem height cap is reached at 32rem.
const LEAD_SIZES = "(max-width: 1023px) min(100vw - 2.5rem, 32rem), min(47.37vw - 2.84rem, 35rem)";
const LIST_SIZES = "(max-width: 639px) min(100vw - 2.5rem, 32rem), (max-width: 767px) 15rem, 18rem";

function PostImage({ item, width, sizes, lead }: { item: NewsItem; width: number; sizes: string; lead?: boolean }) {
    const fromVideo = Boolean(item.video_url) && !item.thumbnail;
    const src = fromVideo
        ? cloudinaryVideoThumbnail(item.video_url as string, width, Math.round((width * 10) / 16))
        : getStorageUrl(item.thumbnail);
    return (
        <div className="relative aspect-video max-h-72 w-full overflow-hidden bg-tint">
            <Image
                src={src}
                alt=""
                fill
                sizes={sizes}
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                {...(lead ? { preload: true, fetchPriority: "high" as const } : { loading: "lazy" as const })}
            />
            {item.video_url && (
                <span className="tag tag-gold absolute bottom-3 left-3 gap-1.5">
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    Video
                </span>
            )}
        </div>
    );
}

function PostMeta({ item }: { item: NewsItem }) {
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-muted-foreground">
            <span className="tag">{CATEGORY_LABELS[item.category] ?? item.category}</span>
            <time dateTime={item.published_at ?? item.created_at}>{formatDate(item.published_at ?? item.created_at)}</time>
        </div>
    );
}

function ShareButton({ item }: { item: NewsItem }) {
    return (
        <a
            href={`https://wa.me/?text=${encodeURIComponent(`${item.title} ${getShareUrl(item.slug)}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share "${item.title}" on WhatsApp`}
            title="Share on WhatsApp"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
        >
            <WhatsApp className="h-5 w-5" aria-hidden="true" />
        </a>
    );
}

export default function NewsListingClient({ items }: NewsListingClientProps) {
    const [selectedCategory, setSelectedCategory] = useState<(typeof NEWS_CATEGORIES)[number]>("all");
    const [search, setSearch] = useState("");
    const [visibleCount, setVisibleCount] = useState(LOAD_BATCH_SIZE);

    const filtered = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();
        return items.filter((item) => {
            const categoryMatch = selectedCategory === "all" || item.category === selectedCategory;
            const titleMatch = !normalizedSearch || item.title.toLowerCase().includes(normalizedSearch);
            return categoryMatch && titleMatch;
        });
    }, [items, search, selectedCategory]);

    const featured = filtered[0] ?? null;
    const regular = filtered.slice(1);
    const visibleRegular = regular.slice(0, visibleCount);

    const handleCategoryChange = (category: (typeof NEWS_CATEGORIES)[number]) => {
        setSelectedCategory(category);
        setVisibleCount(LOAD_BATCH_SIZE);
    };

    const handleSearchChange = (value: string) => {
        setSearch(value);
        setVisibleCount(LOAD_BATCH_SIZE);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
                    {NEWS_CATEGORIES.map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => handleCategoryChange(category)}
                            aria-pressed={selectedCategory === category}
                            className="chip min-h-11 px-3"
                        >
                            {CATEGORY_LABELS[category]}
                        </button>
                    ))}
                </div>
                <div className="w-full lg:max-w-xs">
                    <label htmlFor="news-search" className="field-label">Search articles</label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <input
                            id="news-search"
                            type="search"
                            value={search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Search by title"
                            className="field pl-10"
                        />
                    </div>
                </div>
            </div>

            {!featured ? (
                <div className="panel p-8 text-center text-muted-foreground">
                    {items.length === 0 ? "No published news yet." : "No articles match your search."}
                </div>
            ) : (
                <>
                    <article className="group grid grid-cols-1 items-center gap-4 lg:grid-cols-[0.9fr_1fr] lg:gap-8">
                        <Link href={`/news/${featured.slug}`} prefetch={false} tabIndex={-1} aria-hidden="true" className="block">
                            <PostImage item={featured} width={640} sizes={LEAD_SIZES} lead />
                        </Link>
                        <div className="space-y-3 wrap-anywhere">
                            <PostMeta item={featured} />
                            <h2 className="display title-lg">
                                <Link href={`/news/${featured.slug}`} prefetch={false} className="hover:text-primary">
                                    {featured.title}
                                </Link>
                            </h2>
                            <p className="text-base leading-relaxed text-muted-foreground">{excerpt(featured.content, 240)}</p>
                            <div className="flex items-center gap-3 pt-2">
                                <Link href={`/news/${featured.slug}`} prefetch={false} className="btn btn-primary">
                                    {featured.video_url ? "Watch video" : "Read article"}
                                    <ArrowRight className="btn-arrow" aria-hidden="true" />
                                </Link>
                                <ShareButton item={featured} />
                            </div>
                        </div>
                    </article>

                    {visibleRegular.length > 0 && (
                        <ul className="divide-y divide-border border-y border-border">
                            {visibleRegular.map((item) => (
                                <li key={item.id}>
                                    <article className="group grid grid-cols-1 gap-4 py-5 wrap-anywhere sm:grid-cols-[15rem_1fr] md:grid-cols-[18rem_1fr] md:gap-6">
                                        <Link href={`/news/${item.slug}`} prefetch={false} tabIndex={-1} aria-hidden="true" className="block">
                                            <PostImage item={item} width={576} sizes={LIST_SIZES} />
                                        </Link>
                                        <div className="space-y-3">
                                            <PostMeta item={item} />
                                            <h3 className="display title-md">
                                                <Link href={`/news/${item.slug}`} prefetch={false} className="hover:text-primary">
                                                    {item.title}
                                                </Link>
                                            </h3>
                                            <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">{excerpt(item.content, 150)}</p>
                                            <div className="flex items-center gap-4 pt-1">
                                                <Link href={`/news/${item.slug}`} prefetch={false} className="link inline-flex min-h-11 items-center gap-1.5">
                                                    {item.video_url ? "Watch video" : "Read article"}
                                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                                </Link>
                                                <ShareButton item={item} />
                                            </div>
                                        </div>
                                    </article>
                                </li>
                            ))}
                        </ul>
                    )}

                    {regular.length > visibleCount && (
                        <div className="text-center">
                            <button type="button" onClick={() => setVisibleCount((prev) => prev + LOAD_BATCH_SIZE)} className="btn btn-outline">
                                Load more
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
