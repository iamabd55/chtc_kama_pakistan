import { z } from "zod";
import { isSafeLink, isSafeLinkOrStoragePath } from "./siteLinks.ts";
import { sanitizeDashes } from "../sanitizeDashes.ts";

export const MEDIA_TABLES = ["gallery_items", "client_logos", "certifications"] as const;
export type MediaTable = (typeof MEDIA_TABLES)[number];

export const GALLERY_CATEGORIES = ["product", "event", "facility", "delivery"] as const;

export const MEDIA_COLUMNS: Record<MediaTable, readonly string[]> = {
    gallery_items: ["title", "image_url", "category", "display_order", "is_active"],
    client_logos: ["name", "logo_url", "website_url", "display_order", "is_active"],
    certifications: ["title", "thumbnail_url", "document_url", "description", "display_order", "is_active"],
};

const text = (max: number) => z.string().trim().min(1).max(max).transform(sanitizeDashes);
const optionalText = (max: number) =>
    z.string().trim().max(max).transform(sanitizeDashes).nullable().optional().transform((v) => (v ? v : null));
const media = z.string().trim().min(1).max(1000).refine(isSafeLinkOrStoragePath, "must be a safe image path or http(s) URL");
const optionalMedia = z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .refine((v) => !v || isSafeLinkOrStoragePath(v), "must be a safe image path or http(s) URL")
    .transform((v) => (v ? v : null));
const optionalUrl = z
    .string()
    .trim()
    .max(1000)
    .nullable()
    .optional()
    .refine((v) => !v || isSafeLink(v), "must be empty, a site path, or an http(s) URL")
    .transform((v) => (v ? v : null));
const order = z.coerce.number().int().min(0).max(100000).default(0);

export const mediaSchemas = {
    gallery_items: z.object({
        title: text(200),
        image_url: media,
        category: z.enum(GALLERY_CATEGORIES),
        display_order: order,
        is_active: z.boolean().default(true),
    }),
    client_logos: z.object({
        name: text(200),
        logo_url: media,
        website_url: optionalUrl,
        display_order: order,
        is_active: z.boolean().default(true),
    }),
    certifications: z.object({
        title: text(200),
        thumbnail_url: optionalMedia,
        document_url: optionalUrl,
        description: optionalText(1000),
        display_order: order,
        is_active: z.boolean().default(true),
    }),
} as const;

export const isMediaTable = (value: unknown): value is MediaTable =>
    typeof value === "string" && (MEDIA_TABLES as readonly string[]).includes(value);

/** Validate a full row for insert, or a partial row for update. Only whitelisted columns survive. */
export function parseMediaRow(table: MediaTable, input: unknown, partial: boolean) {
    const schema = mediaSchemas[table];
    const allowed = new Set(MEDIA_COLUMNS[table]);
    const raw = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
    const picked = Object.fromEntries(Object.entries(raw).filter(([k]) => allowed.has(k)));
    // Partial updates must not get defaults for fields the caller did not send.
    const result = partial
        ? (schema as z.ZodObject<z.ZodRawShape>).partial().safeParse(picked)
        : schema.safeParse(picked);
    if (!result.success) {
        const issue = result.error.issues[0];
        return { ok: false as const, error: `${issue.path.join(".") || "row"}: ${issue.message}` };
    }
    const entries = Object.entries(result.data as Record<string, unknown>);
    const data = Object.fromEntries(partial ? entries.filter(([k]) => k in picked) : entries);
    if (partial && Object.keys(data).length === 0) return { ok: false as const, error: "No fields to update" };
    return { ok: true as const, data };
}
