"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, WhatsApp } from "@/components/site/icons";
import OfficialBrandBadge from "@/components/site/OfficialBrandBadge";

export type SpotlightSlide = {
    name: string;
    slug: string;
    brand: string;
    description: string;
    href: string;
    quoteHref: string;
    image: string | null;
    specs: { label: string; value: string }[];
    whatsappHref: string | null;
};

const AUTOPLAY_MS = 7000;
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Featured products, one at a time, sliding sideways.
 * Every slide sits in the same grid cell so the section keeps the height of the tallest one and never jumps.
 * It advances on its own, pauses while hovered, focused or in a hidden tab, and can be swiped on phones.
 */
export default function SpotlightCarousel({ slides }: { slides: SpotlightSlide[] }) {
    const [active, setActive] = useState(0);
    const [direction, setDirection] = useState(1);
    const [paused, setPaused] = useState(false);
    const reduceMotion = useReducedMotion();
    const count = slides.length;
    const rootRef = useRef<HTMLElement>(null);

    const go = useCallback(
        (next: number, dir: number) => {
            setDirection(dir);
            setActive(((next % count) + count) % count);
        },
        [count]
    );
    const next = useCallback(() => go(active + 1, 1), [active, go]);
    const previous = useCallback(() => go(active - 1, -1), [active, go]);

    useEffect(() => {
        if (count < 2 || paused || reduceMotion) return;
        const timer = window.setTimeout(() => {
            if (document.visibilityState === "visible") next();
        }, AUTOPLAY_MS);
        return () => window.clearTimeout(timer);
    }, [active, count, paused, reduceMotion, next]);

    const onDragEnd = (_: unknown, info: PanInfo) => {
        const swipe = info.offset.x + info.velocity.x * 0.2;
        if (swipe < -60) next();
        else if (swipe > 60) previous();
    };

    const offset = reduceMotion ? 0 : 56;
    const variants = {
        enter: (dir: number) => ({ opacity: 0, x: dir * offset }),
        center: { opacity: 1, x: 0 },
        exit: (dir: number) => ({ opacity: 0, x: -dir * offset }),
    };

    return (
        <section
            ref={rootRef}
            aria-roledescription="carousel"
            aria-label="Featured vehicles"
            className="section-sm overflow-hidden bg-white"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(event) => {
                if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setPaused(false);
            }}
        >
            <div className="container">
                <div className="flex items-center justify-between gap-4">
                    <p className="title-sm flex items-center gap-3 text-primary">
                        <span aria-hidden="true" className="block h-1.5 w-12 -skew-x-[32deg] bg-kama-gold" />
                        New on our range
                    </p>
                    {count > 1 && (
                        <div className="flex items-center gap-2">
                            <button type="button" onClick={previous} aria-label="Previous vehicle" className="btn btn-outline h-11 w-11 p-0">
                                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                            </button>
                            <button type="button" onClick={next} aria-label="Next vehicle" className="btn btn-outline h-11 w-11 p-0">
                                <ChevronRight aria-hidden="true" className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </div>

                <div className="mt-4 grid">
                    {/* Invisible copies of every slide hold the height of the tallest, so switching never moves the page. */}
                    {slides.map((slide) => (
                        <div key={`spacer-${slide.slug}`} aria-hidden="true" inert className="invisible" style={{ gridArea: "1 / 1" }}>
                            <SlideBody slide={slide} spacer />
                        </div>
                    ))}
                    <AnimatePresence initial={false} custom={direction}>
                        <motion.div
                            key={slides[active].slug}
                            custom={direction}
                            variants={variants}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{ duration: reduceMotion ? 0.2 : 0.55, ease: EASE }}
                            drag={count > 1 && !reduceMotion ? "x" : false}
                            dragConstraints={{ left: 0, right: 0 }}
                            dragElastic={0.18}
                            onDragEnd={onDragEnd}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${active + 1} of ${count}: ${slides[active].name}`}
                            style={{ gridArea: "1 / 1", touchAction: "pan-y" }}
                        >
                            <SlideBody slide={slides[active]} />
                        </motion.div>
                    </AnimatePresence>
                </div>

                {count > 1 && (
                    <div className="mt-6 flex items-center justify-center gap-2" role="group" aria-label="Choose a vehicle">
                        {slides.map((slide, index) => (
                            <button
                                key={slide.slug}
                                type="button"
                                onClick={() => go(index, index > active ? 1 : -1)}
                                aria-label={`Show ${slide.name}`}
                                aria-current={index === active}
                                className="flex h-11 items-center px-1"
                            >
                                <span
                                    className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${index === active ? "w-8 bg-primary" : "w-4 bg-border"}`}
                                />
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

/** One vehicle: text, specs and buttons beside its photo. As a spacer it only takes up the same room. */
function SlideBody({ slide, spacer = false }: { slide: SpotlightSlide; spacer?: boolean }) {
    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
            <div className="min-w-0">
                <h2 className="display title-lg">
                    <Link href={slide.href} className="underline-offset-4 hover:underline" draggable={false}>{slide.name}</Link>
                </h2>
                {slide.description && <p className="lede mt-3 max-w-xl">{slide.description}</p>}

                {slide.specs.length > 0 && (
                    <dl className="mt-5 grid grid-cols-2 gap-x-5 border-t border-border sm:grid-cols-4 lg:grid-cols-2">
                        {slide.specs.map((spec) => (
                            <div key={spec.label} className="border-b border-border py-3">
                                <dt className="text-sm text-muted-foreground">{spec.label}</dt>
                                <dd className="title-sm mt-0.5 wrap-anywhere">{spec.value}</dd>
                            </div>
                        ))}
                    </dl>
                )}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    <Link href={slide.quoteHref} prefetch={false} className="btn btn-primary" draggable={false}>
                        Get latest price
                        <ArrowRight className="btn-arrow" aria-hidden="true" />
                    </Link>
                    <Link href={slide.href} className="btn btn-outline" draggable={false}>
                        View details
                    </Link>
                    {slide.whatsappHref && (
                        <a href={slide.whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-outline" draggable={false}>
                            <WhatsApp aria-hidden="true" />
                            WhatsApp inquiry
                        </a>
                    )}
                </div>
            </div>

            <div className="relative order-first aspect-[4/3] overflow-hidden rounded-[8px] bg-kama-blue-light lg:order-none">
                {slide.image && !spacer && (
                    <Image
                        src={slide.image}
                        alt={`${slide.name} in Pakistan`}
                        fill
                        sizes="(max-width: 1023px) calc(100vw - 2.5rem), 640px"
                        loading="lazy"
                        draggable={false}
                        className="pointer-events-none object-cover"
                    />
                )}
                {!spacer && <OfficialBrandBadge brand={slide.brand} variant="overlay" className="absolute left-3 top-3 sm:left-4 sm:top-4" />}
            </div>
        </div>
    );
}
