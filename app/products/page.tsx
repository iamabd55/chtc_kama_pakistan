import { createPublicServerClient } from "@/lib/supabase/publicServer";
import PageHero from "@/components/site/PageHero";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import ProductsExplorer from "@/components/products/ProductsExplorer";

export const revalidate = 60;

export const metadata = {
    title: "Products - Al Nasir Motors Pakistan",
    description: "Browse our full range of commercial vehicles - trucks, buses, EVs and more.",
};

export default async function ProductsPage() {
    const supabase = createPublicServerClient();
    const headers = await getSiteContent("pageHeaders");

    const [{ data: categories }, { data: products }] = await Promise.all([
        supabase
            .from("categories")
            .select("id, name, slug")
            .eq("is_active", true)
            .order("display_order", { ascending: true }),
        supabase
            .from("products")
            .select("id, name, slug, brand, category_id, thumbnail, short_description, model_year, is_featured, created_at, category:categories(name)")
            .eq("is_active", true)
            .neq("brand", "joylong")
            .order("created_at", { ascending: false }),
    ]);

    const cats = categories ?? [];
    const prods = (products ?? []).map(({ category, ...product }) => ({
        ...product,
        category: Array.isArray(category) ? category[0] : category,
    }));

    const brandCount = new Set(prods.map((p) => p.brand)).size;

    return (
        <>
            <PageHero
                title={headers.products.title}
                text={headers.products.text}
                meta={
                    <>
                        <span>{cats.length} categories</span>
                        <span>{prods.length} vehicles</span>
                        <span>{brandCount} brands</span>
                    </>
                }
            />
            <ProductsExplorer categories={cats} products={prods} />
        </>
    );
}
