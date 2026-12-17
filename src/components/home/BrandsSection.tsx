"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import { belowFold, MOTION_OK } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import type { SiteContent } from "@/lib/siteContent";
import { getStorageUrl } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils";

/** Panel colour, and the slanted band behind the vehicle in a neighbouring shade. */
const TONES: Record<string, { panel: string; band: string }> = {
    blue: { panel: "bg-primary text-white", band: "bg-kama-blue-dark" },
    light: { panel: "bg-kama-blue-light text-ink", band: "bg-primary/20" },
    gold: { panel: "bg-kama-gold-dark text-white", band: "bg-kama-gold" },
};

/**
 * One panel per brand, stacked like cards: each sticks under the header while the
 * next slides over it and pushes it back. Sticky positioning does the holding, so
 * it stays smooth on phones; GSAP only adds the depth and drives the vehicles in.
 */
export default function BrandsSection({ content }: { content: SiteContent["home"] }) {
    const root = useRef<HTMLElement>(null);

    useSectionGSAP(
        ({ gsap }) => {
            gsap.matchMedia().add(MOTION_OK, () => {
                const slots = gsap.utils.toArray<HTMLElement>(".brand-slot");
                slots.forEach((slot, index) => {
                    const next = slots[index + 1];
                    if (next) {
                        gsap.to(slot.querySelector(".brand-panel"), {
                            scale: 0.9,
                            rotateX: -9,
                            yPercent: -3,
                            transformPerspective: 1100,
                            transformOrigin: "50% 0%",
                            ease: "none",
                            scrollTrigger: { trigger: next, start: "top 92%", end: "top 96px", scrub: true },
                        });
                        gsap.to(slot.querySelector(".brand-shade"), {
                            opacity: 0.35,
                            ease: "none",
                            scrollTrigger: { trigger: next, start: "top 70%", end: "top 96px", scrub: true },
                        });
                    }

                    if (!belowFold(slot)) return;
                    gsap.timeline({ scrollTrigger: { trigger: slot, start: "top 88%", end: "top 22%", scrub: 0.6 } })
                        .from(slot.querySelector(".brand-band"), { xPercent: 70, ease: "power2.out" }, 0)
                        .from(slot.querySelector(".brand-vehicle"), { xPercent: 85, ease: "power2.out" }, 0);
                });
            });
        },
        { scope: root, dependencies: [content.brandTiles.length] }
    );

    if (content.brandTiles.length === 0) return null;

    return (
        <section ref={root} className="section bg-white">
            <div className="container">
                <h2 data-words className="display title-lg max-w-2xl">{content.brandsTitle}</h2>
                <div className="mt-7 space-y-5 md:mt-9 md:space-y-8">
                    {content.brandTiles.map((tile, index) => {
                        const tone = TONES[tile.tone] ?? TONES.light;
                        return (
                            <div
                                key={`${tile.title}-${index}`}
                                className="brand-slot motion-safe:sticky"
                                style={{ top: `calc(5.25rem + ${index * 0.75}rem)` }}
                            >
                                <Link
                                    href={tile.link || "/brands"}
                                    prefetch={false}
                                    className={cn(
                                        "brand-panel group relative flex h-[min(25rem,62svh)] overflow-hidden rounded-[8px] p-6 md:h-[min(25rem,58svh)] md:p-10",
                                        tone.panel
                                    )}
                                >
                                    <span aria-hidden="true" className="brand-band absolute inset-y-0 -right-[30%] w-[85%] md:-right-[12%] md:w-[60%]">
                                        <span className={cn("block h-full -skew-x-[32deg]", tone.band)} />
                                    </span>

                                    <span className="relative z-10 flex flex-col items-start justify-between">
                                        <span className="display title-lg max-w-[11ch]">{tile.title}</span>
                                        <span className="grid h-11 w-11 place-items-center rounded-[4px] bg-white text-ink transition-transform duration-200 group-hover:translate-x-1">
                                            <ArrowRight className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                    </span>

                                    {tile.image && (
                                        <span className="brand-vehicle pointer-events-none absolute bottom-4 right-4 h-[52%] w-[78%] md:bottom-7 md:right-10 md:h-[80%] md:w-[52%]">
                                            <Image
                                                src={tile.image.startsWith("/") ? tile.image : getStorageUrl(tile.image)}
                                                alt=""
                                                fill
                                                sizes="(max-width: 768px) 80vw, 40rem"
                                                loading="lazy"
                                                className="object-contain object-right-bottom"
                                            />
                                        </span>
                                    )}
                                    <span aria-hidden="true" className="brand-shade pointer-events-none absolute inset-0 z-20 bg-ink opacity-0" />
                                </Link>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
