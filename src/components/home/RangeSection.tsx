"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import { belowFold, DESKTOP_MOTION, MOBILE_MOTION } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import type { SiteContent } from "@/lib/siteContent";
import type { Category } from "@/lib/supabase/types";
import { getStorageUrl } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils";

export type RangeCategory = Pick<Category, "name" | "slug" | "description" | "image" | "hover_image"> & { count: number };

interface RangeSectionProps {
    categories: RangeCategory[];
    content: SiteContent["home"];
}

/**
 * Every active category. On desktop the row drives past while the section is held in place.
 * On phones it swipes: the row rolls in from the right, and the card in the middle comes forward.
 */
export default function RangeSection({ categories, content }: RangeSectionProps) {
    const root = useRef<HTMLElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLUListElement>(null);
    const [hoverPhotos, setHoverPhotos] = useState<Record<string, "loading" | "ready">>({});

    useSectionGSAP(
        ({ gsap, ScrollTrigger }) => {
            const mm = gsap.matchMedia();
            mm.add(DESKTOP_MOTION, () => {
                const section = root.current;
                const row = track.current;
                const view = viewport.current;
                if (!section || !row || !view) return;

                view.scrollLeft = 0;
                gsap.set(view, { overflow: "visible" });
                const distance = () => Math.max(0, row.scrollWidth - document.documentElement.clientWidth);
                if (distance() === 0) return;
                // However many categories there are, the section is never held for more than about two screens.
                const hold = () => Math.min(distance(), window.innerHeight * 2.2);

                const scrollY = window.scrollY;
                const height = section.offsetHeight;
                const drive = gsap.to(row, {
                    x: () => -distance(),
                    ease: "none",
                    scrollTrigger: {
                        trigger: root.current,
                        start: "top 72px",
                        end: () => `+=${hold()}`,
                        pin: true,
                        // PageMotion may have registered downstream entrances before this pin.
                        refreshPriority: 1,
                        scrub: 0.6,
                        anticipatePin: 1,
                        invalidateOnRefresh: true,
                    },
                });
                const trigger = drive.scrollTrigger!;
                const spacer = section.parentElement;
                if (scrollY > trigger.start && spacer?.classList.contains("pin-spacer")) {
                    // Preserve the viewport even if the browser already anchored the scroll.
                    const added = spacer.offsetHeight - height;
                    if (added > 0) {
                        window.scrollTo({ top: scrollY + added, behavior: "instant" });
                        ScrollTrigger.refresh();
                        trigger.getTween()?.progress(1);
                    }
                }

                gsap.to(".range-progress", {
                    scaleX: 1,
                    ease: "none",
                    scrollTrigger: { trigger: root.current, start: "top 72px", end: () => `+=${hold()}`, scrub: 0.6 },
                });

                gsap.utils.toArray<HTMLElement>(".range-image").forEach((image) => {
                    gsap.fromTo(
                        image,
                        { xPercent: -5 },
                        {
                            xPercent: 5,
                            ease: "none",
                            scrollTrigger: { trigger: image, containerAnimation: drive, start: "left right", end: "right left", scrub: true },
                        }
                    );
                });

                // Keyboard users tab to cards that are off to the side: bring the page to them.
                const onFocus = (event: FocusEvent) => {
                    const card = (event.target as HTMLElement).closest("li");
                    if (!card || !(event.target as HTMLElement).matches(":focus-visible")) return;
                    const progress = gsap.utils.clamp(0, 1, (card.offsetLeft - 40) / distance());
                    window.scrollTo({ top: trigger.start + progress * (trigger.end - trigger.start) });
                };
                row.addEventListener("focusin", onFocus);
                return () => row.removeEventListener("focusin", onFocus);
            });
            mm.add(MOBILE_MOTION, () => {
                const row = track.current;
                const view = viewport.current;
                if (!row || !view) return;

                // Moving the scroller, not the row, keeps the cards' positions inside it measurable.
                if (belowFold(view)) {
                    gsap.from(view, {
                        x: () => view.clientWidth * 0.9,
                        ease: "power2.out",
                        scrollTrigger: { trigger: root.current?.querySelector(".range-head"), start: "top 85%", end: "top 50%", scrub: 0.5 },
                    });
                }

                gsap.utils.toArray<HTMLElement>(".range-card").forEach((card) => {
                    const swipe = { trigger: card, scroller: view, horizontal: true, scrub: true } as const;
                    gsap.fromTo(
                        card,
                        { scale: 0.88, rotateY: -16, opacity: 0.55, transformPerspective: 900 },
                        { scale: 1, rotateY: 0, opacity: 1, ease: "none", scrollTrigger: { ...swipe, start: "left 100%", end: "right 100%" } }
                    );
                    gsap.fromTo(
                        card.querySelector(".range-image"),
                        { xPercent: -5 },
                        { xPercent: 5, ease: "none", scrollTrigger: { ...swipe, start: "left right", end: "right left" } }
                    );
                });

                const bar = gsap.quickSetter(".range-progress", "scaleX");
                const onSwipe = () => bar(view.scrollLeft / Math.max(1, view.scrollWidth - view.clientWidth));
                view.addEventListener("scroll", onSwipe, { passive: true });
                return () => view.removeEventListener("scroll", onSwipe);
            });
        },
        { scope: root, dependencies: [categories.length] }
    );

    if (categories.length === 0) return null;

    return (
        <section ref={root} className="overflow-hidden bg-tint">
            <div className="section flex flex-col gap-7 lg:min-h-[calc(100svh-72px)] lg:justify-center lg:gap-9 lg:py-8">
                <div className="range-head container flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                    <div>
                        <h2 data-words className="display title-lg">{content.rangeTitle}</h2>
                        {content.rangeText && <p className="lede mt-3 max-w-xl">{content.rangeText}</p>}
                    </div>
                    <Link href="/products" className="btn btn-outline self-start md:self-auto">
                        {content.rangeButtonLabel}
                        <ArrowRight className="btn-arrow" aria-hidden="true" />
                    </Link>
                </div>

                <div ref={viewport} className="no-scrollbar snap-x snap-mandatory scroll-px-5 overflow-x-auto md:scroll-px-8">
                    <ul
                        ref={track}
                        className="flex w-max gap-5 px-5 md:px-8 lg:gap-6 xl:px-[calc((100vw-1280px)/2+2rem)]"
                    >
                        {categories.map((category) => (
                            <li key={category.slug} className="range-card w-[min(74vw,21rem)] snap-start lg:w-[clamp(19rem,44svh,25rem)]">
                                <Link
                                    href={`/products/${category.slug}`}
                                    prefetch={false}
                                    className="group block"
                                    onPointerEnter={(event) => {
                                        if (event.pointerType === "touch" || !category.hover_image || hoverPhotos[category.slug]) return;
                                        setHoverPhotos((photos) => ({ ...photos, [category.slug]: "loading" }));
                                    }}
                                >
                                    <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] bg-kama-blue-light">
                                        {category.image && (
                                            <div className="range-image absolute inset-y-0 -inset-x-[6%]">
                                                <Image
                                                    src={getStorageUrl(category.image)}
                                                    alt=""
                                                    fill
                                                    sizes="(max-width: 1023px) 82vw, 440px"
                                                    loading="lazy"
                                                    className={cn("object-cover transition-opacity duration-500", hoverPhotos[category.slug] === "ready" && "group-hover:opacity-0")}
                                                />
                                                {category.hover_image && hoverPhotos[category.slug] && (
                                                    <Image
                                                        src={getStorageUrl(category.hover_image)}
                                                        alt=""
                                                        fill
                                                        sizes="(max-width: 1023px) 82vw, 440px"
                                                        loading="lazy"
                                                        onLoad={() => setHoverPhotos((photos) => ({ ...photos, [category.slug]: "ready" }))}
                                                        className={cn("object-cover opacity-0 transition-opacity duration-500", hoverPhotos[category.slug] === "ready" && "group-hover:opacity-100")}
                                                    />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-4 flex items-baseline justify-between gap-4">
                                        <h3 className="display title-md group-hover:text-primary">{category.name}</h3>
                                        <span className="shrink-0 text-sm font-semibold text-primary">
                                            {category.count} {category.count === 1 ? "model" : "models"}
                                        </span>
                                    </div>
                                    {category.description && (
                                        <p className="mt-2 line-clamp-3 text-[0.9375rem] leading-relaxed text-muted-foreground lg:line-clamp-2">
                                            {category.description}
                                        </p>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="container motion-reduce:hidden" aria-hidden="true">
                    <div className="h-[3px] bg-kama-blue-light">
                        <div className="range-progress h-full origin-left scale-x-0 bg-kama-gold" />
                    </div>
                </div>
            </div>
        </section>
    );
}
