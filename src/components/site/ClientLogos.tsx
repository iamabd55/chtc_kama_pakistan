"use client";

import { useRef } from "react";
import Image from "next/image";
import { belowFold, MOTION_OK } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import { cn } from "@/lib/utils";

interface ClientLogosProps {
    title: string;
    text?: string;
    clients: { id: string; name: string; logo: string }[];
    className?: string;
}

/** Enough repeats that the strip never runs out on a very wide screen. */
const COPIES = 4;

/** Client logos on equal white plates. The strip drifts, and speeds up with the visitor's scrolling. */
export default function ClientLogos({ title, text, clients, className }: ClientLogosProps) {
    const root = useRef<HTMLElement>(null);
    const strip = useRef<HTMLDivElement>(null);

    useSectionGSAP(
        ({ gsap, ScrollTrigger }) => {
            gsap.matchMedia().add(MOTION_OK, () => {
                const view = strip.current;
                if (!view) return;

                const drift = gsap.to(".logo-set", { xPercent: -100, duration: clients.length * 4.5, ease: "none", repeat: -1, paused: true });
                const easeSpeed = gsap.quickTo(drift, "timeScale", { duration: 0.9, ease: "power2.out" });
                const speed = (value: number) => easeSpeed(value, drift.timeScale());

                ScrollTrigger.create({
                    trigger: root.current,
                    start: "top bottom",
                    end: "bottom top",
                    onToggle: (self) => {
                        drift.paused(!self.isActive);
                    },
                    onUpdate: (self) => {
                        const boost = gsap.utils.clamp(1, 7, 1 + Math.abs(self.getVelocity()) / 350);
                        if (boost > drift.timeScale()) drift.timeScale(boost);
                        speed(1);
                    },
                });

                if (belowFold(view)) {
                    gsap.from(".logo-plate", {
                        autoAlpha: 0,
                        filter: "blur(10px)",
                        scale: 0.94,
                        duration: 0.8,
                        ease: "power3.out",
                        stagger: 0.07,
                        scrollTrigger: { trigger: view, start: "top 94%", once: true },
                    });
                }

                const hold = () => speed(0);
                const release = () => speed(1);
                view.addEventListener("pointerenter", hold);
                view.addEventListener("pointerleave", release);
                return () => {
                    view.removeEventListener("pointerenter", hold);
                    view.removeEventListener("pointerleave", release);
                };
            });
        },
        { scope: root, dependencies: [clients.length] }
    );

    if (clients.length === 0) return null;

    return (
        <section ref={root} className={cn("section-sm overflow-hidden bg-white", className)}>
            <div className="container grid items-center gap-7 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12">
                <div>
                    <h2 className="display title-lg">{title}</h2>
                    {text && <p className="mt-2 max-w-md text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">{text}</p>}
                </div>
                <div ref={strip} className="logo-strip -mx-5 flex overflow-hidden md:-mx-8 lg:mx-0">
                    {Array.from({ length: COPIES }, (_, copy) => (
                        <ul key={copy} aria-hidden={copy > 0 || undefined} className="logo-set flex shrink-0 gap-3 pr-3 md:gap-4 md:pr-4">
                            {clients.map((client) => (
                                <li
                                    key={client.id}
                                    className="logo-plate grid h-[5.25rem] w-36 place-items-center rounded-[8px] border border-border bg-white px-5 md:h-24 md:w-44"
                                >
                                    <Image
                                        src={client.logo}
                                        alt={copy === 0 ? client.name : ""}
                                        width={96}
                                        height={40}
                                        loading="lazy"
                                        className="max-h-11 w-auto max-w-full object-contain md:max-h-12"
                                    />
                                </li>
                            ))}
                        </ul>
                    ))}
                </div>
            </div>
        </section>
    );
}
