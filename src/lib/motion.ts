/** Motion only runs for visitors who have not asked for less of it. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const DESKTOP_MOTION = `(min-width: 1024px) and ${MOTION_OK}`;

export const MOBILE_MOTION = `(max-width: 1023px) and ${MOTION_OK}`;

/** Words start soft and slightly low, then sharpen into place. */
export const WORDS_FROM = { autoAlpha: 0, y: "0.45em", filter: "blur(8px)" };

export function belowFold(element: Element) {
    return element.getBoundingClientRect().top >= window.innerHeight;
}
