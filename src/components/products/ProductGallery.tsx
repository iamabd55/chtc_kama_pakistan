"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, Maximize2 } from "@/components/site/icons";
import { LazyMotion, domAnimation, AnimatePresence, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";

interface ProductGalleryProps {
    thumbnail: string;
    images: string[];
    name: string;
}

export default function ProductGallery({ thumbnail, images, name }: ProductGalleryProps) {
    const reduce = useReducedMotion();
    const allImages = useMemo(() => [thumbnail, ...images], [thumbnail, images]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [lightbox, setLightbox] = useState(false);
    const openerRef = useRef<HTMLButtonElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);

    const goTo = useCallback(
        (idx: number) => {
            setActiveIndex(((idx % allImages.length) + allImages.length) % allImages.length);
        },
        [allImages.length]
    );

    const close = useCallback(() => {
        setLightbox(false);
        openerRef.current?.focus();
    }, []);

    useEffect(() => {
        if (!lightbox) return;
        closeRef.current?.focus();
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
            else if (e.key === "ArrowLeft") goTo(activeIndex - 1);
            else if (e.key === "ArrowRight") goTo(activeIndex + 1);
            else if (e.key === "Tab") {
                // Only the close button and arrows are focusable; keep focus inside the dialog.
                const nodes = document.querySelectorAll<HTMLElement>("[data-lightbox] button");
                if (nodes.length === 0) return;
                const first = nodes[0];
                const last = nodes[nodes.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [lightbox, activeIndex, close, goTo]);

    const dur = reduce ? 0 : 0.2;

    return (
        <LazyMotion features={domAnimation}>
            <div className="space-y-2">
                <button
                    ref={openerRef}
                    type="button"
                    onClick={() => setLightbox(true)}
                    aria-label={`Open ${name} image ${activeIndex + 1} of ${allImages.length} full size`}
                    className="group relative block aspect-[16/11] max-h-[24rem] w-full cursor-zoom-in overflow-hidden rounded-[8px] border border-border bg-white"
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <m.div
                            key={activeIndex}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: dur }}
                            className="absolute inset-0"
                        >
                            <Image
                                src={allImages[activeIndex]}
                                alt={`${name}, image ${activeIndex + 1}`}
                                fill
                                className="object-contain p-2"
                                sizes="(max-width: 1023px) 92vw, 600px"
                                fetchPriority={activeIndex === 0 ? "high" : undefined}
                                preload={activeIndex === 0}
                            />
                        </m.div>
                    </AnimatePresence>
                    <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-[4px] border border-border bg-white text-foreground" aria-hidden="true">
                        <Maximize2 className="h-4 w-4" />
                    </span>
                </button>

                {allImages.length > 1 && (
                    <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Image thumbnails">
                        {allImages.map((img, i) => (
                            <li key={`${img}-${i}`} className="shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setActiveIndex(i)}
                                    aria-label={`Show image ${i + 1} of ${allImages.length}`}
                                    aria-current={i === activeIndex}
                                    className={`relative block h-16 w-20 overflow-hidden rounded-[4px] border-2 bg-white transition-colors ${
                                        i === activeIndex ? "border-primary" : "border-border hover:border-primary"
                                    }`}
                                >
                                    <Image src={img} alt="" fill className="object-contain p-1" sizes="80px" loading="lazy" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <AnimatePresence>
                {lightbox && (
                    <m.div
                        data-lightbox
                        role="dialog"
                        aria-modal="true"
                        aria-label={`${name} image viewer`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: dur }}
                        className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/90"
                        onClick={close}
                    >
                        <button
                            ref={closeRef}
                            type="button"
                            onClick={close}
                            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-[4px] bg-white text-foreground"
                            aria-label="Close image viewer"
                        >
                            <X className="h-5 w-5" aria-hidden="true" />
                        </button>

                        {allImages.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); goTo(activeIndex - 1); }}
                                    className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] bg-white text-foreground"
                                    aria-label="Previous image"
                                >
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); goTo(activeIndex + 1); }}
                                    className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] bg-white text-foreground"
                                    aria-label="Next image"
                                >
                                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </>
                        )}

                        <div className="relative h-[78vh] w-[calc(100vw-7rem)] max-w-5xl rounded-[8px] bg-white" onClick={(e) => e.stopPropagation()}>
                            <Image
                                src={allImages[activeIndex]}
                                alt={`${name}, image ${activeIndex + 1}`}
                                fill
                                className="object-contain p-2"
                                sizes="90vw"
                            />
                        </div>

                        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm font-semibold text-white" aria-live="polite">
                            {activeIndex + 1} / {allImages.length}
                        </p>
                    </m.div>
                )}
            </AnimatePresence>
        </LazyMotion>
    );
}
