import { sanitizeDashes } from "../sanitizeDashes.ts";

/** Content fields that become a link or an image on the public site. */
export const LINK_FIELD_NAMES = [
    "link",
    "heroPrimaryLink",
    "heroSecondaryLink",
    "officialUrl",
    "websiteUrl",
    "image",
    "logo",
    "ctaImage",
    "fabricationImage",
] as const;

const LINK_FIELDS = new Set<string>(LINK_FIELD_NAMES);

/** Empty, a site path ("/x", never "//x"), or an http(s) URL. Never javascript: or data:. */
export function isSafeLink(value: string): boolean {
    const v = value.trim();
    if (v === "") return true;
    if (/[\u0000-\u001f\u007f\\]/.test(v)) return false;
    if (v.startsWith("/")) return !v.startsWith("//");
    try {
        const url = new URL(v);
        return (url.protocol === "http:" || url.protocol === "https:") && url.hostname !== "";
    } catch {
        return false;
    }
}

/** Same as isSafeLink, plus storage paths such as "gallery/x.jpg". */
export function isSafeLinkOrStoragePath(value: string): boolean {
    const v = value.trim();
    if (isSafeLink(v)) return true;
    if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return false;
    return /^[A-Za-z0-9][A-Za-z0-9._ ()%/-]*$/.test(v) && !v.includes("..") && !v.includes("//");
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** Replace em and en dashes in every string, however deeply nested. */
export function sanitizeDashesDeep<T>(value: T): T {
    if (typeof value === "string") return sanitizeDashes(value) as T;
    if (Array.isArray(value)) return value.map((item) => sanitizeDashesDeep(item)) as T;
    if (isRecord(value)) {
        return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitizeDashesDeep(v)])) as T;
    }
    return value;
}

/** Name of the first link or image field holding an unsafe value, or null. */
export function findUnsafeLinkField(value: unknown): string | null {
    if (Array.isArray(value)) {
        for (const item of value) {
            const found = findUnsafeLinkField(item);
            if (found) return found;
        }
        return null;
    }
    if (isRecord(value)) {
        for (const [key, item] of Object.entries(value)) {
            if (LINK_FIELDS.has(key) && typeof item === "string" && !isSafeLink(item)) return key;
            const found = findUnsafeLinkField(item);
            if (found) return found;
        }
    }
    return null;
}

/** Move one list entry; out-of-range moves return the list unchanged. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return [...list];
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
}

/** Field keys that should be edited in a textarea. */
export function isLongTextField(key: string, value: string): boolean {
    return value.length > 70 || /text|intro|summary|statement|blurb|message/i.test(key);
}

/** "heroLineOne" -> "Hero line one". */
export function humanizeKey(key: string): string {
    const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
