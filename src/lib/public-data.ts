import { publicCache } from "@/lib/public-cache";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { fetchApprovedTestimonials } from "@/lib/testimonials";

export const getNavigation = publicCache("navigation", async () => {
    const { data } = await createPublicServerClient().from("categories")
        .select("name, slug, description, image, hover_image, products(name, slug, brand, is_active)")
        .eq("is_active", true).order("display_order").throwOnError();
    return data;
});

export const getQuoteCategories = publicCache("quote-categories", async () => {
    const { data } = await createPublicServerClient().from("categories").select("id, name")
        .eq("is_active", true).order("display_order").throwOnError();
    return data;
});

export const getQuoteProducts = publicCache("quote-products", async () => {
    const { data } = await createPublicServerClient().from("products").select("id, name, slug")
        .eq("is_active", true).neq("brand", "joylong").order("name").throwOnError();
    return data;
});

export const getComparisonProducts = publicCache("comparison-products", async (ids: string[]) => {
    const { data } = await createPublicServerClient().from("products").select("*, category:categories(*)")
        .in("id", ids).eq("is_active", true).neq("brand", "joylong").throwOnError();
    return data;
});

export const getTestimonials = publicCache("approved-testimonials", async (limit?: number) =>
    fetchApprovedTestimonials(createPublicServerClient(), limit)
);

export const getHomeDealers = publicCache("home-dealers", async () => {
    const { data } = await createPublicServerClient().from("dealers").select("id, name, city, phone")
        .eq("is_active", true).order("created_at").limit(6).throwOnError();
    return data;
});

export const getDealers = publicCache("dealers", async () => {
    const { data } = await createPublicServerClient().from("dealers").select("*")
        .eq("is_active", true).order("city").order("name").throwOnError();
    return data;
});

// Invalid UUIDs are missing pages. Let database failures propagate.
function missingId(error: { code?: string }) {
    if (error.code === "22P02") return null;
    throw error;
}

const readDealer = publicCache("dealer", async (id: string) => {
    const { data } = await createPublicServerClient().from("dealers").select("*")
        .eq("id", id).eq("is_active", true).maybeSingle().throwOnError();
    return data;
});

export const getDealer = (id: string) => readDealer(id).catch(missingId);

export const getCareers = publicCache("careers", async () => {
    const { data } = await createPublicServerClient().from("career_posts").select("*")
        .eq("is_active", true).order("deadline").throwOnError();
    return data;
});

const readCareer = publicCache("career", async (id: string) => {
    const { data } = await createPublicServerClient().from("career_posts").select("*")
        .eq("id", id).eq("is_active", true).maybeSingle().throwOnError();
    return data;
});

export const getCareer = (id: string) => readCareer(id).catch(missingId);
