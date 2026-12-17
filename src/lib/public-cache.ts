import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";

const SITE_TAG = "public-site";

export function publicCache<Args extends unknown[], T>(key: string, read: (...args: Args) => Promise<T>) {
    return cache(unstable_cache(read, [key], { tags: [SITE_TAG], revalidate: 120 }));
}

export function expireSite() {
    revalidateTag(SITE_TAG, { expire: 0 });
    revalidatePath("/", "layout");
}
