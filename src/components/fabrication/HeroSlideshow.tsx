"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "@/components/site/icons";

interface HeroSlideshowProps {
    slides: { image: string; title: string }[];
    /** Milliseconds each slide stays up. */
    interval?: number;
}

export default function HeroSlideshow({ slides, interval = 5000 }: HeroSlideshowProps) {
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);
    const [reduced, setReduced] = useState(false);

    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const sync = () => setReduced(query.matches);
        sync();
        query.addEventListener("change", sync);
        return () => query.removeEventListener("change", sync);
    }, []);

    const playing = !paused && !reduced && slides.length > 1;

    useEffect(() => {
        if (!playing) return;
        const timer = setInterval(() => setCurrent((prev) => (prev + 1) % slides.length), interval);
        return () => clearInterval(timer);
    }, [playing, slides.length, interval]);

    if (slides.length === 0) return null;

    return (
        <div className="min-w-0 w-full max-w-xl overflow-hidden rounded-[8px] bg-white" role="group" aria-roledescription="carousel" aria-label="Fabrication gallery">
            <div className="relative aspect-video">
                {slides.map((slide, i) => (
                    <div key={slide.image + i} aria-hidden={i !== current} className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${i === current ? "opacity-100" : "opacity-0"}`}>
                        <Image
                            src={slide.image}
                            alt={slide.title}
                            fill
                            className="object-cover"
                            sizes="(max-width: 1023px) min(92vw, 576px), min(44vw, 576px)"
                            fetchPriority={i === 0 ? "high" : undefined}
                            loading={i === 0 ? "eager" : "lazy"}
                        />
                    </div>
                ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 px-3 py-1 max-sm:flex-col max-sm:pt-2">
                <p className="min-w-0 wrap-anywhere text-[0.9375rem] font-semibold" aria-live={playing ? "off" : "polite"}>
                    {slides[current]?.title}
                </p>
                <div className="flex flex-wrap items-center">
                    {slides.map((slide, i) => (
                        <button
                            key={slide.image + i}
                            type="button"
                            onClick={() => setCurrent(i)}
                            aria-label={`Show slide ${i + 1}: ${slide.title}`}
                            aria-current={i === current}
                            className="flex size-11 px-1 items-center justify-center"
                        >
                            <span className={`h-1.5 w-full ${i === current ? "bg-primary" : "bg-border"}`} />
                        </button>
                    ))}
                    {slides.length > 1 && !reduced && (
                        <button
                            type="button"
                            onClick={() => setPaused((value) => !value)}
                            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                            className="ml-1 flex size-11 items-center justify-center rounded-[4px] border border-border text-foreground hover:border-primary hover:text-primary"
                        >
                            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
