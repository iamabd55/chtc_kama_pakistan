import { publicCache } from "@/lib/public-cache";
import type { SiteSettings } from "@/lib/supabase/types";
import { createPublicServerClient } from "@/lib/supabase/publicServer";

const readSettings = publicCache("settings", async (): Promise<SiteSettings | null> => {
    const supabase = createPublicServerClient();

    const { data } = await supabase
        .from("site_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle().throwOnError();

    return (data as SiteSettings | null) ?? null;
});

export const getPublicSiteSettings = () => readSettings().catch((error) => {
    console.error("[settings] fetch failed:", error.message);
    return null;
});
