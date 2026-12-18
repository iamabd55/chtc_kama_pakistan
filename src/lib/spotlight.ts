/**
 * The product the site puts first: on the home page, at the top of the products list and on its brand page.
 * Change the slug to spotlight another product. The row itself lives in the products table.
 */
export const SPOTLIGHT_PRODUCT_SLUG = "kama-sp7-van";

/** Products in the home page carousel, in order. The first is the spotlight product. */
export const SPOTLIGHT_PRODUCT_SLUGS = [SPOTLIGHT_PRODUCT_SLUG, "kama-x63-truck"];

/** Interactive 3D exterior viewers in public/models, by product slug. */
export const PRODUCT_3D_VIEWERS: Record<string, { src: string; title: string }> = {
    "kama-sp7-van": { src: "/models/kama-sp7-van.html", title: "KAMA SP7 Van interactive 3D exterior" },
};

/** Products listed before all others, in this order: the carousel products, then the rest. */
export const PINNED_PRODUCT_SLUGS = [...SPOTLIGHT_PRODUCT_SLUGS, "kama-sp6-van"];

/** Position of a pinned product, or Infinity for any other product. */
export function pinRank(slug: string): number {
    const index = PINNED_PRODUCT_SLUGS.indexOf(slug);
    return index === -1 ? Infinity : index;
}

/** Puts the pinned products first and keeps the order of the rest. */
export function spotlightFirst<T extends { slug: string }>(items: T[]): T[] {
    return items
        .map((item, index) => ({ item, index }))
        .sort((a, b) => pinRank(a.item.slug) - pinRank(b.item.slug) || a.index - b.index)
        .map(({ item }) => item);
}
