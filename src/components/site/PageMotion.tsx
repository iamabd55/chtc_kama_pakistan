"use client";

import { usePagePath } from "@/hooks/usePagePath";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { belowFold, MOTION_OK, WORDS_FROM } from "@/lib/motion";

const targets = "[data-words], [data-rise]";

/**
 * Scroll entrances for any public page, opted into from markup:
 *   data-words  on a plain-text heading: its words sharpen in one after another
 *   data-rise   on a grid or list: its children rise in, in sequence
 * Anything already on screen when it is found is left alone, so nothing flashes.
 */
export default function PageMotion() {
    const pathname = usePagePath();

    useGSAP(
        () => {
            const main = document.getElementById("main");
            if (!main) return;

            gsap.matchMedia().add(MOTION_OK, (context) => {
                const seen = new WeakSet<Element>();
                let retry: ReturnType<typeof setTimeout>;
                let retriesLeft = 50;
                // Registered on this context so late arrivals are cleaned up with the rest.
                const scan = context.add("scan", () => {
                    let waiting = false;
                    const ready: HTMLElement[] = [];
                    for (const element of main.querySelectorAll<HTMLElement>(targets)) {
                        if (seen.has(element)) continue;
                        if (!isHydrated(element)) {
                            waiting = true;
                            continue;
                        }
                        seen.add(element);
                        if (belowFold(element)) ready.push(element);
                    }
                    for (const element of ready) {
                        if (element.hasAttribute("data-words")) sharpenWords(element);
                        else riseChildren(element);
                    }
                    clearTimeout(retry);
                    if (waiting && retriesLeft-- > 0) retry = setTimeout(() => scan(), 100);
                });
                scan();

                // Pages with a loading state stream their content in after the route has changed.
                let frame = 0;
                const observer = new MutationObserver((records) => {
                    if (frame || !records.some(hasMotionTargets)) return;
                    frame = requestAnimationFrame(() => {
                        frame = 0;
                        scan();
                    });
                });
                observer.observe(main, { childList: true, subtree: true });
                return () => {
                    observer.disconnect();
                    cancelAnimationFrame(frame);
                    clearTimeout(retry);
                };
            });

            // Text reflows when the web font arrives, which moves every trigger below it.
            if (document.fonts.status !== "loading") return;
            let active = true;
            document.fonts.ready.then(() => {
                // ScrollTrigger already refreshes on window load.
                if (active && document.readyState === "complete") ScrollTrigger.refresh();
            });
            return () => {
                active = false;
            };
        },
        { dependencies: [pathname], revertOnUpdate: true }
    );

    return null;
}

function hasMotionTargets(record: MutationRecord) {
    for (const node of record.addedNodes) {
        if (node instanceof Element && (node.matches(targets) || node.querySelector(targets))) return true;
    }
    return false;
}

/**
 * React hydrates a page in pieces, and changing markup it has not reached yet causes a mismatch.
 * It tags each element it has taken over; without that tag an element simply stays as it is.
 */
const isHydrated = (element: Element) => Object.keys(element).some((key) => key.startsWith("__reactFiber$"));

/**
 * Both entrances touch the page only at the moment an element reaches the window's edge.
 * The tag above can appear slightly before React is finished, so nothing is prepared early.
 */
function sharpenWords(heading: HTMLElement) {
    ScrollTrigger.create({
        trigger: heading,
        start: "top bottom",
        once: true,
        onEnter: () => {
            const split = SplitText.create(heading, { type: "words" });
            gsap.from(split.words, {
                ...WORDS_FROM,
                duration: 0.7,
                delay: 0.15,
                ease: "power3.out",
                stagger: { each: 0.06, ease: "power1.out" },
                onComplete: () => split.revert(),
            });
        },
    });
}

/** Batched by what enters together, so a long grid on a phone animates card by card as it is reached. */
function riseChildren(list: HTMLElement) {
    ScrollTrigger.batch(gsap.utils.toArray<HTMLElement>(list.children), {
        start: "top bottom",
        once: true,
        onEnter: (batch) => {
            gsap.from(batch, {
                autoAlpha: 0,
                y: 36,
                duration: 0.7,
                delay: 0.1,
                ease: "power3.out",
                stagger: 0.09,
                clearProps: "transform,opacity,visibility",
            });
        },
    });
}
