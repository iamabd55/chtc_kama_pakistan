/**
 * Converts em dashes (U+2014) and en dashes (U+2013) to plain ASCII hyphens.
 */
export function sanitizeDashes(value: string): string {
    return value.replace(/[\u2014\u2013]/g, "-");
}

export function sanitizeNullableDashes(value: string | null | undefined): string | null {
    if (value == null) return null;
    const cleaned = sanitizeDashes(value);
    return cleaned;
}

export function sanitizeStringArray(items: string[] | null | undefined): string[] {
    if (!Array.isArray(items)) return [];
    return items.map((item) => sanitizeDashes(item));
}

export function sanitizeSpecsRecord(
    specs: Record<string, string | number> | null | undefined
): Record<string, string | number> {
    if (!specs || typeof specs !== "object") return {};
    const out: Record<string, string | number> = {};
    for (const [key, val] of Object.entries(specs)) {
        const cleanKey = sanitizeDashes(key);
        const cleanVal = typeof val === "string" ? sanitizeDashes(val) : val;
        out[cleanKey] = cleanVal;
    }
    return out;
}
