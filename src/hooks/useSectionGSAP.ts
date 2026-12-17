"use client";

import { useLayoutEffect, type RefObject } from "react";

type Library = typeof import("@/lib/gsap");
type Setup = (library: Library) => void;
type Section = { element: HTMLElement; setup: Setup };
let library: Library | null | undefined;
let started = false;
const waiting = new Set<() => void>();
const interactions = ["scroll", "touchstart", "wheel", "keydown", "focusin"];
const pending: Section[] = [];
let cancelIdle: (() => void) | undefined;

export function onMotionReady(ready: () => void) {
    if (library === null) return;
    if (library) {
        ready();
        return;
    }
    waiting.add(ready);
    if (!started && waiting.size === 1) {
        for (const event of interactions) window.addEventListener(event, load, { capture: true, passive: true });
        if (document.readyState === "complete") schedule();
        else window.addEventListener("load", schedule, { once: true });
    }
    return () => {
        waiting.delete(ready);
        if (!waiting.size && !started) stopWaiting();
    };
}

async function load() {
    if (started) return;
    started = true;
    stopWaiting();

    try {
        library = await import("@/lib/gsap");
    } catch {
        library = null;
        pending.length = 0;
        waiting.clear();
        return;
    }
    for (const ready of waiting) ready();
    waiting.clear();
}

function schedule() {
    if (cancelIdle) return;
    const run = () => {
        cancelIdle = undefined;
        if (!library) return load();
        runFirst();
        if (pending.length) schedule();
    };
    if (window.requestIdleCallback) {
        const id = window.requestIdleCallback(run, { timeout: 500 });
        cancelIdle = () => window.cancelIdleCallback(id);
    } else {
        const id = window.setTimeout(run, 32);
        cancelIdle = () => window.clearTimeout(id);
    }
}

function stopWaiting() {
    cancelIdle?.();
    cancelIdle = undefined;
    window.removeEventListener("load", schedule);
    for (const event of interactions) window.removeEventListener(event, load, { capture: true });
}

function stopIfEmpty() {
    if (pending.length) return;
    waiting.delete(startQueue);
    if (!waiting.size || library) stopWaiting();
    window.removeEventListener("scroll", prepareNearby);
    window.removeEventListener("resize", prepareNearby);
    window.removeEventListener("focusin", prepareFocus, true);
}

function runFirst() {
    const section = pending.shift();
    stopIfEmpty();
    if (library) section?.setup(library);
}

// A pin can move every later section. Measure the next one only after setup.
function prepareNearby() {
    while (pending.length && pending[0].element.getBoundingClientRect().top < window.innerHeight * 1.5) {
        runFirst();
    }
}

function prepareFocus() {
    const index = pending.findIndex(({ element }) => element.contains(document.activeElement));
    for (let i = 0; i <= index; i++) runFirst();
}

function startQueue() {
    if (!pending.length) return;
    window.addEventListener("scroll", prepareNearby, { passive: true });
    window.addEventListener("resize", prepareNearby);
    window.addEventListener("focusin", prepareFocus, true);
    prepareFocus();
    prepareNearby();
    if (pending.length) schedule();
}

function enqueue(section: Section) {
    pending.push(section);
    pending.sort((a, b) => a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    if (pending.length === 1) onMotionReady(startQueue);
    else if (library) prepareNearby();
    return () => {
        const index = pending.indexOf(section);
        if (index !== -1) pending.splice(index, 1);
        stopIfEmpty();
    };
}

export function useSectionGSAP(
    setup: Setup,
    { scope, dependencies = [] }: { scope: RefObject<HTMLElement | null>; dependencies?: unknown[] }
) {
    useLayoutEffect(() => {
        const element = scope.current;
        if (!element || library === null) return;
        let context: gsap.Context | undefined;
        const cancel = enqueue({
            element,
            setup: (library) => {
                context = library.gsap.context(() => setup(library), element);
            },
        });
        return () => {
            cancel();
            context?.revert();
        };
        // Callers specify when the section needs rebuilding.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, dependencies);
}
