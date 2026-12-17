"use client";

import { useRef } from "react";
import ContentIcon from "@/components/site/ContentIcon";
import { belowFold, DESKTOP_MOTION, MOBILE_MOTION, MOTION_OK } from "@/lib/motion";
import { useSectionGSAP } from "@/hooks/useSectionGSAP";
import type { SiteContent } from "@/lib/siteContent";
import { cn } from "@/lib/utils";

/** tan(32deg), the slant of the Kama mark. */
const SLANT = 0.625;

/** Scattered evenly by the golden ratio, so server and browser agree on every position. */
const STREAKS = Array.from({ length: 54 }, (_, index) => [Math.round(((index * 61.803) % 100) * 10) / 10, Math.round(((index + 0.5) / 54) * 1600 - 300) / 10]);

export default function WhySection({ content }: { content: SiteContent["home"] }) {
    const root = useRef<HTMLElement>(null);

    useSectionGSAP(
        (library) => {
            const { gsap, ScrollTrigger } = library;
            const mm = gsap.matchMedia();
            mm.add(MOTION_OK, (context) => {
                ScrollTrigger.create({
                    trigger: ".why-stage",
                    start: "top 200%",
                    once: true,
                    onEnter: () => context.add(() => setupReading(library)),
                });
            });

            mm.add({ desktop: DESKTOP_MOTION, mobile: MOBILE_MOTION }, ({ conditions }) => {
                const desktop = conditions?.desktop;
                const values = gsap.utils.toArray<HTMLElement>(".why-value");
                values.forEach((element, index) => {
                    const stat = element.parentElement!;
                    if (!belowFold(stat)) return;
                    const timeline = gsap.timeline({
                        defaults: { ease: "power3.out" },
                        scrollTrigger: { trigger: stat, start: "top 90%", once: true },
                    });
                    timeline.from(stat.querySelector(".why-rule"), { scaleX: 0, duration: 0.5 }, desktop ? index * 0.12 : 0);

                    const match = /^(\D*)(\d+)(.*)$/.exec(element.dataset.value ?? "");
                    if (!match) return;
                    const [, before, number, after] = match;
                    const counter = { value: 0 };
                    timeline.from(element, { opacity: 0.16, y: 14, duration: 0.6 });
                    timeline.to(counter, {
                        value: Number(number),
                        duration: 0.9,
                        onUpdate: () => {
                            const text = `${before}${Math.round(counter.value)}${after}`;
                            if (element.textContent !== text) element.textContent = text;
                        },
                        onComplete: () => { element.textContent = element.dataset.value!; },
                    }, "<");
                });

                gsap.utils.toArray<HTMLElement>(".why-point").forEach((point, index) => {
                    if (!belowFold(point)) return;
                    const start = desktop ? index * 0.14 : 0;
                    gsap.timeline({
                        defaults: { ease: "power3.out" },
                        scrollTrigger: { trigger: point, start: "top 94%", once: true },
                    })
                        .from(point.querySelector("svg"), { scale: 0.6, rotate: -14, opacity: 0, duration: 0.7, ease: "back.out(2)" }, start)
                        .from(point.querySelector("svg [opacity]"), { scale: 0, transformOrigin: "50% 100%", duration: 0.6 }, start + 0.2)
                        .from(point.querySelector("div"), { opacity: 0.16, y: 24, duration: 0.7 }, start + 0.08);
                });

                return () => {
                    for (const element of values) element.textContent = element.dataset.value!;
                };
            });
        },
        { scope: root }
    );

    return (
        <section ref={root} className="bg-white">
            <div className="why-stage relative bg-kama-blue-dark text-white motion-safe:h-[230svh]">
                <div className="sticky top-0 flex items-center overflow-hidden motion-safe:h-svh">
                    {[0, 1, 2].map((layer) => (
                        <div key={layer} aria-hidden="true" className="why-streaks pointer-events-none absolute inset-0">
                            {STREAKS.filter((_, index) => index % 3 === layer).map(([left, top], index) => (
                                <span
                                    key={index}
                                    className={cn("absolute block -skew-x-[32deg]", index % 4 === 0 ? "bg-kama-gold" : "bg-white")}
                                    style={{ left: `${left}%`, top: `${top}%`, width: 1 + layer, height: 10 + layer * 13, opacity: 0.25 + layer * 0.2 }}
                                />
                            ))}
                        </div>
                    ))}
                    <div className="container relative py-16 motion-safe:pt-28">
                        <h2 className="title-sm flex items-center gap-3">
                            <span aria-hidden="true" className="block h-1.5 w-12 -skew-x-[32deg] bg-kama-gold" />
                            {content.whyTitle}
                        </h2>
                        <p className="sr-only">{content.whyStatement}</p>
                        <p
                            aria-hidden="true"
                            className="why-statement display mt-4 text-[clamp(2.125rem,1.3rem+3.4vw,4.75rem)] !leading-[1.1]"
                        >
                            {content.whyStatement}
                        </p>
                    </div>
                </div>
            </div>

            <div className="container section-sm">
                {content.whyStats.length > 0 && (
                    <dl className="grid gap-5 md:grid-cols-3 md:gap-8">
                        {content.whyStats.map((stat, index) => (
                            <div key={`${stat.label}-${index}`} className="relative grid grid-cols-[31%_1fr] content-start gap-x-3 pt-4 md:flex md:flex-col">
                                <dt className="title-sm col-start-2 md:order-2 md:mt-2">
                                    <span aria-hidden="true" className="why-rule absolute inset-x-0 top-0 h-[3px] origin-left bg-primary" />
                                    {stat.label}
                                </dt>
                                <dd data-value={stat.value} className="why-value display col-start-1 row-span-2 row-start-1 text-[clamp(2.25rem,1.8rem+1.6vw,3.25rem)] tabular-nums [overflow-wrap:anywhere] md:order-1">{stat.value}</dd>
                                {stat.text && <dd className="col-start-2 mt-1 max-w-sm text-pretty text-[0.9375rem] text-muted-foreground md:order-3">{stat.text}</dd>}
                            </div>
                        ))}
                    </dl>
                )}

                {content.whyPoints.length > 0 && (
                    <ul className="mt-8 grid border-t border-border sm:grid-cols-2 md:mt-10 lg:grid-cols-4">
                        {content.whyPoints.map((point, index) => (
                            <li
                                key={`${point.title}-${index}`}
                                className="why-point flex gap-3 border-b border-border py-4 sm:pr-4 lg:border-b-0 lg:pb-0 lg:pt-6"
                            >
                                <ContentIcon name={point.icon} className="h-11 w-11 shrink-0 text-primary" />
                                <div>
                                    <h3 className="title-sm">{point.title}</h3>
                                    <p className="mt-1 text-[0.9375rem] text-muted-foreground">{point.text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}

function setupReading({ gsap, SplitText }: typeof import("@/lib/gsap")) {
    // Scrolling reads the sentence out: each letter lights up as the page moves under it.
    const [statement] = gsap.utils.toArray<HTMLElement>(".why-statement");
    const split = belowFold(statement) && SplitText.create(statement, { type: "words,chars", aria: "none" });
    const reading = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: ".why-stage", start: "top 45%", end: "bottom bottom", scrub: 0.3 },
    });
    if (split) reading.fromTo(split.chars, { opacity: 0.2 }, { opacity: 1, duration: 0.02, stagger: { amount: 0.84 } }, 0);

    // Light streaks pass at three depths along the slant of the Kama mark.
    gsap.utils.toArray<HTMLElement>(".why-streaks").forEach((layer, index) => {
        const travel = (index + 1) * 22;
        reading.fromTo(layer, { y: `${travel}vh`, x: `${travel * -SLANT}vh` }, { y: `${-travel}vh`, x: `${travel * SLANT}vh`, duration: 1 }, 0);
    });
}
