"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone } from "@/components/site/icons";
import { belowFold, DESKTOP_MOTION, MOBILE_MOTION } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import type { SiteContent } from "@/lib/siteContent";
import type { Dealer } from "@/lib/supabase/types";
import { getStorageUrl } from "@/lib/supabase/storage";

interface CTASectionProps {
    content: SiteContent["home"];
    labels: SiteContent["global"];
    dealers: Pick<Dealer, "id" | "name" | "city" | "phone">[];
}

export default function CTASection({ content, labels, dealers }: CTASectionProps) {
    const root = useRef<HTMLElement>(null);

    const [failedImage, setFailedImage] = useState<string>();
    const showVehicle = content.ctaImage && content.ctaImage !== failedImage;

    useSectionGSAP(
        ({ gsap, ScrollTrigger }) => {
            gsap.matchMedia().add({ desktop: DESKTOP_MOTION, mobile: MOBILE_MOTION }, ({ conditions }) => {
                const desktop = conditions?.desktop;
                gsap.utils.toArray<HTMLElement>(".cta-dealer").forEach((dealer, index) => {
                    if (!belowFold(dealer)) return;
                    gsap.from(dealer, {
                        opacity: 0.2,
                        y: 26,
                        duration: 0.65,
                        delay: desktop ? (index % 3) * 0.12 : 0,
                        ease: "power3.out",
                        scrollTrigger: { trigger: dealer, start: "clamp(top 93%)", once: true },
                    });
                });

                const band = root.current?.querySelector(".cta-band");
                if (!band) return;

                // Measure the stationary band so refreshes during the drive use the same origin.
                if (belowFold(band)) {
                    gsap.fromTo(".cta-vehicle", {
                        x: () => document.documentElement.clientWidth - band.getBoundingClientRect().left,
                    }, {
                        x: 0,
                        ease: "none",
                        scrollTrigger: {
                            trigger: band,
                            start: "top bottom",
                            end: desktop ? "clamp(top 54%)" : "clamp(top 58%)",
                            scrub: 0.3,
                            invalidateOnRefresh: true,
                        },
                    });
                }

                const dashes = gsap.to(".cta-dashes", { x: 48, duration: 0.55, ease: "none", repeat: -1, paused: true });
                const bob = gsap.to(".cta-body", { y: -1.5, duration: 0.55, ease: "sine.inOut", repeat: -1, yoyo: true, paused: true });
                ScrollTrigger.create({
                    trigger: root.current,
                    start: "top bottom",
                    end: "bottom top",
                    onToggle: ({ isActive }) => {
                        dashes.paused(!isActive);
                        bob.paused(!isActive);
                    },
                });
            });
        },
        { scope: root, dependencies: [showVehicle] }
    );

    return (
        <section ref={root} className="relative overflow-hidden bg-kama-blue-dark text-white">
            <div className="container section-sm relative">
                <div className={`grid items-center gap-8 lg:gap-12 ${showVehicle ? "lg:grid-cols-[1fr_1.1fr]" : "max-w-3xl"}`}>
                    <div>
                        <h2 data-words className="display title-lg">{content.ctaTitle}</h2>
                        <p className="lede mt-4 max-w-xl text-white">{content.ctaText}</p>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <Link href="/get-quote" className="btn btn-white">
                                {labels.quoteButtonLabel}
                                <ArrowRight className="btn-arrow" aria-hidden="true" />
                            </Link>
                            <Link href="/find-dealer" prefetch={false} className="btn btn-outline-white">
                                {labels.dealerButtonLabel}
                            </Link>
                        </div>
                    </div>
                    {showVehicle && (
                        <div className="cta-band -mx-5 pt-1 md:-mx-8 lg:mx-0">
                            <div className="cta-vehicle mx-auto w-[90%] max-w-[39rem] lg:w-full">
                                <div className="cta-body relative aspect-[790/274]">
                                    <Image
                                        src={content.ctaImage.startsWith("/") ? content.ctaImage : getStorageUrl(content.ctaImage)}
                                        alt=""
                                        fill
                                        sizes="(max-width: 700px) 90vw, (max-width: 1023px) 624px, 48vw"
                                        loading="lazy"
                                        className="object-contain object-bottom"
                                        onError={() => setFailedImage(content.ctaImage)}
                                    />
                                </div>
                            </div>
                            <div aria-hidden="true" className="overflow-hidden border-t border-white/70 pt-2">
                                <svg className="cta-dashes relative -left-[48px] h-0.5 w-[calc(100%+48px)]" focusable="false">
                                    <line x2="100%" y1="1" y2="1" stroke="currentColor" strokeWidth="2" strokeDasharray="26 22" />
                                </svg>
                            </div>
                        </div>
                    )}
                </div>

                {dealers.length > 0 && (
                    <ul className="mt-8 grid gap-x-8 border-t border-white/30 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3">
                        {dealers.map((dealer) => (
                            <li key={dealer.id} className="cta-dealer border-b border-white/30 py-2 last:border-b-0 sm:border-b-0">
                                <h3 className="display title-md">
                                    <Link href={`/find-dealer/${dealer.id}`} prefetch={false} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{dealer.city}</Link>
                                </h3>
                                <p className="text-[0.9375rem]">{dealer.name}</p>
                                <a href={`tel:${dealer.phone.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
                                    <Phone className="h-4 w-4" aria-hidden="true" />
                                    {dealer.phone}
                                </a>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
