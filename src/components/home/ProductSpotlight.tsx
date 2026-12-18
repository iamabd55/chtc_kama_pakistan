import { publicCache } from "@/lib/public-cache";
import { SPOTLIGHT_PRODUCT_SLUGS } from "@/lib/spotlight";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getStorageUrl } from "@/lib/supabase/storage";
import type { Product } from "@/lib/supabase/types";
import SpotlightCarousel, { type SpotlightSlide } from "./SpotlightCarousel";

export type SpotlightProduct = Pick<Product, "name" | "slug" | "brand" | "short_description" | "thumbnail" | "specs"> & {
    category: { slug: string; name: string } | null;
};

/** The specs buyers compare first, in order of preference. The first four a product has are shown. */
const SPEC_KEYS = ["Seating Capacity", "Suggested Payload", "Engine", "Body Type", "Wheelbase (mm)", "Gearshift", "Brake System"];

/** Reads the carousel products in SPOTLIGHT_PRODUCT_SLUGS order. Resolves to [] when the read fails, so the home page never breaks. */
export const getSpotlightProducts = publicCache("spotlight-products", async (): Promise<SpotlightProduct[]> => {
    try {
        const { data, error } = await createPublicServerClient()
            .from("products")
            .select("name, slug, brand, short_description, thumbnail, specs, category:categories(slug, name)")
            .in("slug", SPOTLIGHT_PRODUCT_SLUGS)
            .eq("is_active", true);
        if (error || !data) return [];
        return data
            .map((row) => ({ ...row, category: Array.isArray(row.category) ? row.category[0] ?? null : row.category }) as SpotlightProduct)
            .sort((a, b) => SPOTLIGHT_PRODUCT_SLUGS.indexOf(a.slug) - SPOTLIGHT_PRODUCT_SLUGS.indexOf(b.slug));
    } catch {
        return [];
    }
});

/** "Wheelbase (mm)" with "3450" reads as "Wheelbase" with "3450 mm". */
function formatSpec(key: string, value: string | number) {
    const unit = /^(.*?)\s*\(([^)]+)\)$/.exec(key);
    return unit ? { label: unit[1], value: `${value} ${unit[2]}` } : { label: key, value: String(value) };
}

interface ProductSpotlightProps {
    products: SpotlightProduct[];
    /** WhatsApp number from site settings, in any format. No link is shown without one. */
    whatsappNumber?: string | null;
}

export default function ProductSpotlight({ products, whatsappNumber }: ProductSpotlightProps) {
    const whatsappDigits = String(whatsappNumber ?? "").replace(/\D/g, "");

    const slides: SpotlightSlide[] = products
        .filter((product) => product.category?.slug)
        .map((product) => {
            const specs = SPEC_KEYS.flatMap((key) => {
                const value = product.specs?.[key];
                return value === undefined || value === null || value === "" ? [] : [formatSpec(key, value)];
            }).slice(0, 4);
            return {
                name: product.name,
                slug: product.slug,
                brand: product.brand,
                description: product.short_description ?? "",
                href: `/products/${product.category!.slug}/${product.slug}`,
                quoteHref: `/get-quote?product=${encodeURIComponent(product.slug)}`,
                image: product.thumbnail ? getStorageUrl(product.thumbnail) : null,
                specs,
                whatsappHref: whatsappDigits
                    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hello, I would like the latest price of the ${product.name}.`)}`
                    : null,
            };
        });

    if (slides.length === 0) return null;
    return <SpotlightCarousel slides={slides} />;
}
