"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import { belowFold, DESKTOP_MOTION, MOBILE_MOTION } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import type { SiteContent } from "@/lib/siteContent";
import { getStorageUrl } from "@/lib/supabase/storage";

interface FabricationSectionProps {
    content: SiteContent["home"];
    services: SiteContent["fabrication"]["services"];
}

export default function FabricationSection({ content, services }: FabricationSectionProps) {
    const root = useRef<HTMLElement>(null);

    useSectionGSAP(
        ({ gsap }) => {
            gsap.matchMedia().add({ desktop: DESKTOP_MOTION, mobile: MOBILE_MOTION }, ({ conditions }) => {
                const desktop = conditions?.desktop;
                const frame = root.current?.querySelector(".fabrication-frame");
                if (frame) {
                    // At 5:4, half the frame width gives the Kama mark's 32 degree slant.
                    if (belowFold(frame)) {
                        gsap.fromTo(frame, { clipPath: "polygon(0% 0%, 0% 0%, -50% 100%, 0% 100%)" }, {
                            clipPath: "polygon(0% 0%, 150% 0%, 100% 100%, 0% 100%)",
                            ease: "none",
                            scrollTrigger: {
                                trigger: frame,
                                start: desktop ? "top 90%" : "top 84%",
                                end: "center 55%",
                                scrub: 0.25,
                            },
                        });
                    }

                    gsap.fromTo(".fabrication-image", { yPercent: -6 }, {
                        yPercent: 6,
                        ease: "none",
                        scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
                    });
                }

                gsap.utils.toArray<HTMLElement>(".fabrication-service").forEach((row, index) => {
                    if (!belowFold(row)) return;
                    gsap.timeline({
                        defaults: { ease: "power3.out" },
                        scrollTrigger: { trigger: row, start: "top 92%", once: true },
                    })
                        .from(row.querySelector("span"), { scaleX: 0, duration: 0.5 }, desktop ? index * 0.1 : 0)
                        .from(row.querySelectorAll("h3, p"), { y: 18, opacity: 0.16, duration: 0.6, stagger: 0.06 }, "<0.24");
                });
            });
        },
        { scope: root }
    );

    return (
        <section ref={root} className="section-sm bg-tint">
            <div className={`container grid items-center gap-8 lg:gap-12 ${content.fabricationImage ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : "max-w-3xl"}`}>
                {content.fabricationImage && (
                    <div className="fabrication-frame relative mx-auto aspect-[5/4] w-full max-w-[32.5rem] overflow-hidden rounded-[8px]">
                        <Image
                            src={content.fabricationImage.startsWith("/") ? content.fabricationImage : getStorageUrl(content.fabricationImage)}
                            alt="Inside the Al-Bashir fabrication workshop"
                            fill
                            sizes="(max-width: 560px) 100vw, 520px"
                            loading="lazy"
                            className="fabrication-image !-top-[8%] !h-[116%] object-cover"
                        />
                    </div>
                )}
                <div>
                    <h2 data-words className="display title-lg">{content.fabricationTitle}</h2>
                    <p className="lede mt-3">{content.fabricationText}</p>
                    {services.length > 0 && (
                        <ul className="mt-5 border-b border-kama-blue-dark/20">
                            {services.map((service, index) => (
                                <li key={`${service.title}-${index}`} className="fabrication-service relative grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                                    <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px origin-left bg-kama-blue-dark/30" />
                                    <h3 className="title-sm">{service.title}</h3>
                                    <p className="text-[0.9375rem] text-muted-foreground">{service.text}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                    <Link href="/fabrication" prefetch={false} className="btn btn-primary mt-6">
                        {content.fabricationButtonLabel}
                        <ArrowRight className="btn-arrow" aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    );
}
