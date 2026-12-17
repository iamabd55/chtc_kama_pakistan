"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "@/components/site/icons";
import { getStorageUrl } from "@/lib/supabase/storage";
import type { GalleryItem } from "@/lib/supabase/types";

type GalleryCategory = GalleryItem["category"];

const CATEGORY_LABELS: Record<GalleryCategory, string> = {
    product: "Products",
    event: "Events",
    facility: "Facilities",
    delivery: "Deliveries",
};

const CATEGORY_ORDER: GalleryCategory[] = ["product", "event", "facility", "delivery"];

interface GalleryClientProps {
    empty: { title: string; text: string };
    items: GalleryItem[];
}

const resolveImageUrl = (imageUrl: string) => (imageUrl.startsWith("/") ? imageUrl : getStorageUrl(imageUrl));

export default function GalleryClient({ items, empty }: GalleryClientProps) {
    const [activeCategory, setActiveCategory] = useState<"all" | GalleryCategory>("all");
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
    const triggerRef = useRef<HTMLElement | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    const availableCategories = useMemo(
        () => CATEGORY_ORDER.filter((category) => items.some((item) => item.category === category)),
        [items]
    );

    const filtered = useMemo(
        () => (activeCategory === "all" ? items : items.filter((img) => img.category === activeCategory)),
        [activeCategory, items]
    );

    const close = useCallback(() => {
        setLightboxIndex(null);
        triggerRef.current?.focus();
    }, []);

    const step = useCallback(
        (direction: 1 | -1) => {
            setLightboxIndex((current) =>
                current === null || filtered.length === 0 ? current : (current + direction + filtered.length) % filtered.length
            );
        },
        [filtered.length]
    );

    const open = lightboxIndex !== null;
    useEffect(() => {
        if (!open) return;
        closeRef.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") close();
            else if (event.key === "ArrowRight") step(1);
            else if (event.key === "ArrowLeft") step(-1);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = previousOverflow;
        };
    }, [open, close, step]);

    if (items.length === 0) {
        return (
            <div className="border-y border-border py-10 text-center">
                <h2 className="display title-md">{empty.title}</h2>
                <p className="lede mx-auto mt-3 max-w-md">{empty.text}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link href="/products" prefetch={false} className="btn btn-primary">
                        Browse products
                        <ArrowRight className="btn-arrow" aria-hidden="true" />
                    </Link>
                    <Link href="/news" prefetch={false} className="btn btn-outline">
                        Read the news
                    </Link>
                </div>
            </div>
        );
    }

    const current = lightboxIndex !== null ? filtered[lightboxIndex] : null;

    return (
        <>
            {availableCategories.length > 1 && (
                <div role="group" aria-label="Filter by category" className="mb-5 flex flex-wrap gap-2">
                    {(["all", ...availableCategories] as Array<"all" | GalleryCategory>).map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setActiveCategory(category)}
                            aria-pressed={activeCategory === category}
                            className="chip min-h-11 px-3"
                        >
                            {category === "all" ? "All" : CATEGORY_LABELS[category]}
                        </button>
                    ))}
                </div>
            )}

            <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 xl:grid-cols-4">
                {filtered.map((img, idx) => (
                    <li key={`${img.id}-${idx}`}>
                        <button
                            type="button"
                            onClick={(event) => {
                                triggerRef.current = event.currentTarget;
                                setLightboxIndex(idx);
                            }}
                            aria-label={`Open photo: ${img.title}`}
                            className="group block w-full text-left"
                        >
                            <span className="relative block aspect-[4/3] overflow-hidden rounded-[8px] border border-border bg-tint">
                                <Image
                                    src={resolveImageUrl(img.image_url)}
                                    alt=""
                                    fill
                                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                    sizes="(max-width: 767px) 46vw, (max-width: 1279px) 31vw, 292px"
                                    loading={idx === 0 ? "eager" : "lazy"}
                                    fetchPriority={idx === 0 ? "high" : undefined}
                                />
                            </span>
                            <span className="mt-2 block wrap-anywhere title-sm group-hover:text-primary">{img.title}</span>
                            <span className="mt-1 block text-sm text-muted-foreground">{CATEGORY_LABELS[img.category] ?? img.category}</span>
                        </button>
                    </li>
                ))}
            </ul>

            {current && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={current.title}
                    className="fixed inset-0 z-[60] flex flex-col bg-ink/95"
                    onClick={close}
                >
                    <div className="flex items-center justify-between gap-4 p-4 text-white">
                        <p className="text-sm font-semibold" aria-live="polite">
                            {(lightboxIndex ?? 0) + 1} of {filtered.length}
                        </p>
                        <button
                            ref={closeRef}
                            type="button"
                            aria-label="Close preview"
                            onClick={close}
                            className="flex h-11 w-11 items-center justify-center rounded-[4px] border border-white/40 hover:bg-white hover:text-ink"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>
                    </div>

                    <div className="relative flex min-h-0 flex-1 items-center justify-center px-14 md:px-20" onClick={(e) => e.stopPropagation()}>
                        <div className="relative h-full w-full max-w-6xl">
                            <Image
                                src={resolveImageUrl(current.image_url)}
                                alt={current.title}
                                fill
                                className="object-contain"
                                sizes="100vw"
                            />
                        </div>
                        {filtered.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    aria-label="Previous photo"
                                    onClick={() => step(-1)}
                                    className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] border border-white/40 text-white hover:bg-white hover:text-ink md:left-6"
                                >
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next photo"
                                    onClick={() => step(1)}
                                    className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] border border-white/40 text-white hover:bg-white hover:text-ink md:right-6"
                                >
                                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </>
                        )}
                    </div>

                    <div className="p-5 text-center text-white" onClick={(e) => e.stopPropagation()}>
                        <p className="title-sm">{current.title}</p>
                        <p className="mt-1 text-sm text-white/80">{CATEGORY_LABELS[current.category] ?? current.category}</p>
                    </div>
                </div>
            )}
        </>
    );
}
