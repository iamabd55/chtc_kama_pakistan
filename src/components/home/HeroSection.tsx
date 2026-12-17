"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "@/components/site/icons";
import { MOTION_OK } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import type { SiteContent } from "@/lib/siteContent";
import { cn } from "@/lib/utils";

export interface HeroSlide {
    src: string;
    alt: string;
    title: string;
    subtitle: string;
    ctaText: string;
    ctaLink: string;
}

// On phones the photo is cropped from a frame wider than the screen, so its size follows the height.
const HERO_SIZES = "(max-width: 1023px) 47vh, 100vw";

/**
 * One full-width photo with the page header lying over it. The entrance and the slideshow run
 * on CSS (see .hero-* in globals.css), so nothing here waits for scripts to become visible.
 */
export default function HeroSection({ slides, content, categories }: {
    slides: HeroSlide[];
    content: SiteContent["home"];
    categories: { name: string; slug: string }[];
}) {
    const root = useRef<HTMLElement>(null);
    const [{ current, previous }, setSlide] = useState({ current: 0, previous: -1 });
    const [paused, setPaused] = useState(false);
    const [onScreen, setOnScreen] = useState(true);
    const [idleAfterLoad, setIdleAfterLoad] = useState(false);

    const [photos, setPhotos] = useState<Record<number, "loaded" | "original" | "failed">>({});

    // `previous` stays visible underneath until the new photo has loaded, so it must be one that has.
    const goTo = (index: number) =>
        setSlide((slide) =>
            slide.current === index ? slide : { current: index, previous: photos[slide.current] === "loaded" ? slide.current : slide.previous }
        );

    // Manual selection bypasses the idle wait.
    useEffect(() => {
        let cancel: (() => void) | undefined;
        const ready = () => setIdleAfterLoad(true);
        const onLoad = () => {
            if (window.requestIdleCallback) {
                const id = window.requestIdleCallback(ready, { timeout: 2000 });
                cancel = () => window.cancelIdleCallback(id);
            } else {
                const id = window.setTimeout(ready, 200);
                cancel = () => window.clearTimeout(id);
            }
        };
        if (document.readyState === "complete") onLoad();
        else window.addEventListener("load", onLoad, { once: true });
        return () => {
            cancel?.();
            window.removeEventListener("load", onLoad);
        };
    }, []);

    useEffect(() => {
        if (!root.current) return;
        const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
        observer.observe(root.current);
        return () => observer.disconnect();
    }, []);

    useSectionGSAP(({ gsap }) => {
        gsap.matchMedia().add(MOTION_OK, () => {
            gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } })
                .to(".hero-photos", { yPercent: 14 }, 0)
                .to(".hero-copy", { y: -40, autoAlpha: 0, duration: 0.35 }, 0.1);
        });
    }, { scope: root });

    const active = slides[current];
    const next = current + 1 < slides.length ? current + 1 : 0;
    const canAdvance = !paused && onScreen && idleAfterLoad && photos[current] && photos[next];

    return (
        <section ref={root} className="relative isolate overflow-hidden bg-night text-white lg:flex lg:h-svh lg:max-h-[68rem] lg:min-h-[40rem] lg:flex-col">
            {slides.length > 0 && (
                <div className="relative -z-10 h-[56svh] min-h-[21rem] overflow-hidden lg:absolute lg:inset-0 lg:h-auto">
                    <div role="group" aria-roledescription="carousel" aria-label="Featured vehicles" className="hero-photos absolute inset-0">
                        {slides.map((slide, index) => {
                            const showing = index === current;
                            if (!idleAfterLoad && index > 0 && !showing && index !== previous && !photos[index]) return null;
                            return (
                                <div
                                    key={`${slide.src}-${index}`}
                                    aria-hidden={!showing}
                                    className={cn(
                                        "absolute inset-0",
                                        showing ? "z-[2]" : index === previous ? "z-[1]" : "invisible",
                                        showing && previous >= 0 && photos[index] === "loaded" && "hero-reveal"
                                    )}
                                >
                                    <div className={cn("absolute inset-0", showing && "hero-settle")}>
                                        <div className="absolute inset-0 xl:left-[9%]">
                                        <Image
                                            src={slide.src}
                                            alt={slide.alt}
                                            fill
                                            sizes={HERO_SIZES}
                                            onLoad={() => setPhotos((all) => ({ ...all, [index]: "loaded" }))}
                                            // If the resized copy cannot be made, ask for the original before giving up.
                                            unoptimized={photos[index] === "original"}
                                            onError={() => setPhotos((all) => ({ ...all, [index]: all[index] === "original" ? "failed" : "original" }))}
                                            className="object-cover object-[64%_50%] lg:object-[40%_50%] xl:object-[0%_50%]"
                                            {...(index === 0 ? { preload: true, fetchPriority: "high" as const } : { loading: "eager" as const })}
                                        />
                                            {/* Wide screens: the scene carries on to the left as its own reflection, which makes room for the copy. */}
                                            <div aria-hidden="true" className="absolute inset-y-0 right-full hidden w-full -scale-x-100 xl:block">
                                                <Image src={slide.src} alt="" fill sizes={HERO_SIZES} unoptimized={photos[index] === "original"} loading="lazy" className="object-cover object-[0%_50%]" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div aria-hidden="true" className="hero-tint absolute inset-0 z-[3]" />
                    {/* On phones the copy follows below, so the photo runs out into its background. */}
                    <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-[3] h-1/3 bg-linear-to-t from-night to-transparent lg:hidden" />
                </div>
            )}

            <div className={cn("hero-copy container pb-8 lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:pb-2 lg:pt-28", slides.length > 0 ? "-mt-6 lg:mt-0" : "pt-40")}>
                <h1 className="display title-hero text-wrap lg:max-w-[6.6em]">
                    {[content.heroLineOne, content.heroLineTwo].filter(Boolean).map((line, index) => (
                        <span key={index} className="-mb-[0.14em] block overflow-clip pb-[0.14em]">
                            <span className="hero-rise block" style={{ animationDelay: `${100 + index * 110}ms` }}>{line} </span>
                        </span>
                    ))}
                </h1>
                <p className="hero-fade mt-4 max-w-[31rem] text-pretty text-[1.0625rem] leading-relaxed text-white lg:mt-5 lg:max-w-[30rem] lg:text-[1.3125rem] lg:leading-normal" style={{ animationDelay: "420ms" }}>
                    {content.heroText}
                </p>
                <div className="hero-fade mt-6 grid grid-cols-2 gap-3 sm:flex lg:mt-8 lg:[&_.btn]:min-h-[3.25rem] lg:[&_.btn]:px-7 lg:[&_.btn]:text-[1.0625rem]" style={{ animationDelay: "520ms" }}>
                    {content.heroPrimaryLabel && (
                        <Link href={content.heroPrimaryLink || "/products"} className="btn btn-white whitespace-nowrap max-sm:px-3">
                            {content.heroPrimaryLabel}
                            <ArrowRight className="btn-arrow" aria-hidden="true" />
                        </Link>
                    )}
                    {content.heroSecondaryLabel && (
                        <Link href={content.heroSecondaryLink || "/get-quote"} className="btn btn-outline-white whitespace-nowrap max-sm:px-3">
                            {content.heroSecondaryLabel}
                        </Link>
                    )}
                </div>

                {slides.length > 1 && (
                    <div className="mt-5 flex items-center lg:mt-8">
                        {slides.map((slide, index) => (
                            <button
                                key={`${slide.src}-${index}`}
                                type="button"
                                onClick={() => goTo(index)}
                                aria-label={`Show slide ${index + 1} of ${slides.length}`}
                                aria-current={index === current}
                                className="group h-11 w-12 pr-2 lg:w-16"
                            >
                                <span className="block h-0.5 overflow-hidden bg-white/35 transition-colors group-hover:bg-white/60">
                                    {index === current && (
                                        <span
                                            className="hero-progress block h-full origin-left bg-white"
                                            style={{ animationPlayState: canAdvance ? "running" : "paused" }}
                                            onAnimationEnd={() => goTo(next)}
                                        />
                                    )}
                                </span>
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => setPaused(!paused)}
                            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                            className="grid h-11 w-11 place-items-center motion-reduce:hidden"
                        >
                            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                        </button>
                    </div>
                )}

                {active && (active.title || active.subtitle) && (
                    <div key={current} className="hero-fade mt-2 max-w-xs lg:absolute lg:bottom-24 lg:right-28 lg:mt-0 lg:text-right">
                        {active.title && <p className="title-md">{active.title}</p>}
                        {active.subtitle && <p className="mt-1 text-[0.9375rem] text-white/90">{active.subtitle}</p>}
                        {active.ctaText && active.ctaLink && (
                            <Link href={active.ctaLink} className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
                                {active.ctaText}
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                )}
            </div>

            {categories.length > 0 && (
                <nav aria-label="Vehicle types" className="hero-fade hidden border-t border-white/20 lg:block" style={{ animationDelay: "640ms" }}>
                    {/* One row only: names that do not fit wrap out of sight, and "all" then leads to them. */}
                    <div className="container flex gap-8 lg:max-2xl:pr-24">
                    <ul className="flex h-[4.25rem] min-w-0 flex-1 flex-wrap justify-between gap-x-6 overflow-hidden">
                        {categories.map((category) => (
                            <li key={category.slug}>
                                <Link
                                    href={`/products/${category.slug}`}
                                    prefetch={false}
                                    className="group relative flex h-[4.25rem] items-center whitespace-nowrap text-base font-semibold text-white/85 transition-colors hover:text-white"
                                >
                                    {category.name}
                                    <span aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 origin-left scale-x-0 bg-kama-gold transition-[scale] duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {categories.length > 7 && (
                        <Link href="/products" className="flex h-[4.25rem] shrink-0 items-center gap-2 text-base font-semibold text-white hover:underline">
                            {content.rangeButtonLabel}
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    )}
                    </div>
                </nav>
            )}
        </section>
    );
}
