import { cache } from "react";
import { getQuoteCategories } from "@/lib/public-data";
import { publicCache } from "@/lib/public-cache";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import {
    DEFAULT_SITE_CONTENT,
    fillTokens,
    formatList,
    isSiteContentKey,
    mergeContent,
    type ContentTokens,
    type SiteContent,
} from "@/lib/siteContent";

/** Saved rows keyed by section. Empty when the table is missing or nothing has been saved yet. */
const readContent = publicCache("site-content", async (): Promise<Partial<Record<keyof SiteContent, unknown>>> => {
    const { data, error } = await createPublicServerClient().from("site_content").select("key, value");
    if (error) throw error;
    const saved: Partial<Record<keyof SiteContent, unknown>> = {};
    for (const row of data ?? []) {
        if (isSiteContentKey(row.key)) saved[row.key] = row.value;
    }
    return saved;
});

export const getSavedSiteContent = () => readContent().catch((error): Partial<SiteContent> => {
    if (error.code !== "PGRST205") console.error("[site-content] fetch failed:", error.message);
    return {};
});

const getBrands = publicCache("model-brands", async () => {
    const { data } = await createPublicServerClient().from("products").select("brand")
        .eq("is_active", true).neq("brand", "joylong").throwOnError();
    return data;
});

const getDealerCities = publicCache("dealer-cities", async () => {
    const { data } = await createPublicServerClient().from("dealers").select("city")
        .eq("is_active", true).order("created_at").throwOnError();
    return data;
});

const getTokens = cache(async (): Promise<ContentTokens> => {
    const [products, categories, dealers] = await Promise.all([
        getBrands().catch(() => []),
        getQuoteCategories().catch(() => []),
        getDealerCities().catch(() => []),
    ]);
    const cities = Array.from(new Set((dealers ?? []).map((dealer) => dealer.city?.trim()).filter(Boolean)));

    return {
        models: String(products?.length ?? 0),
        categories: String(categories?.length ?? 0),
        brands: String(new Set((products ?? []).map((product) => product.brand)).size),
        dealers: String(dealers?.length ?? 0),
        cities: String(cities.length),
        cityList: formatList(cities),
    };
});

/** One section of page copy, with admin edits applied and live tokens filled in. */
export async function getSiteContent<K extends keyof SiteContent>(key: K): Promise<SiteContent[K]> {
    const [saved, tokens] = await Promise.all([getSavedSiteContent(), getTokens()]);
    return fillTokens(mergeContent(DEFAULT_SITE_CONTENT[key], saved[key]), tokens);
}
