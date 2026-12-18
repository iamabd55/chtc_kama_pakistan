import { getSiteContent } from "@/lib/supabase/siteContentServer";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "@/components/site/icons";
import { notFound } from "next/navigation";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import type { Category } from "@/lib/supabase/types";
import PageHero from "@/components/site/PageHero";
import { getStorageUrl } from "@/lib/supabase/storage";
import CategoryProductGrid from "@/components/products/CategoryProductGrid";
import { buildPageMetadata } from "@/lib/seo";
import { spotlightFirst } from "@/lib/spotlight";
import { CATEGORY_SEO } from "@/lib/seo-copy";
import type { Metadata } from "next";

export const revalidate = 60;

interface PageProps {
    params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
    const supabase = createPublicServerClient();
    const { data } = await supabase
        .from("categories")
        .select("slug")
        .eq("is_active", true);

    return (data ?? [])
        .map((category) => category.slug)
        .filter((slug): slug is string => Boolean(slug))
        .map((slug) => ({ category: slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { category: slug } = await params;
    const supabase = createPublicServerClient();

    const { data: category } = await supabase
        .from("categories")
        .select("*")
        .eq("slug", slug)
        .single();

    if (!category) return { title: "Category Not Found" };

    const seo = CATEGORY_SEO[slug];
    return buildPageMetadata({
        title: seo?.title ?? category.name,
        description: seo?.description ?? category.description ?? `Browse our ${category.name} range.`,
        path: `/products/${slug}`,
        imageAlt: `${category.name} commercial vehicles by Al Nasir Motors Pakistan`,
    });
}

export default async function ProductCategoryPage({ params }: PageProps) {
    const { category: slug } = await params;
    const supabase = createPublicServerClient();

    const { data: categoryData } = await supabase
        .from("categories")
        .select("*")
        .eq("slug", slug)
        .single();

    if (!categoryData) notFound();
    const category = categoryData as Category;

    const { emptyCategory } = await getSiteContent("messages");
    const { data: productsData } = await supabase
        .from("products")
        .select("id, name, slug, brand, category_id, thumbnail, short_description, model_year, is_featured, created_at")
        .eq("category_id", category.id)
        .eq("is_active", true)
        .neq("brand", "joylong")
        .order("created_at", { ascending: false });

    const products = spotlightFirst(productsData ?? []);

    return (
        <>
            <PageHero
                title={category.name}
                text={category.description}
                back={{ href: "/products", label: "All products" }}
                meta={<span>{products.length} vehicle{products.length !== 1 ? "s" : ""}</span>}
                aside={
                    category.image ? (
                        <div className="relative aspect-video max-h-64 w-full overflow-hidden rounded-[8px] border border-border bg-white">
                            <Image
                                src={getStorageUrl(category.image)}
                                alt=""
                                fill
                                className="object-contain p-3"
                                sizes="(max-width: 1023px) min(92vw, 456px), 456px"
                                fetchPriority="high"
                                preload
                            />
                        </div>
                    ) : undefined
                }
            />

            <section className="section-sm pt-8 md:pt-10">
                <div className="container">
                    {products.length === 0 ? (
                        <div className="py-10 text-center">
                            <h2 className="display title-md">{emptyCategory.title}</h2>
                            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                                {emptyCategory.text.replace("{name}", category.name)}
                            </p>
                            <Link href="/contact" className="btn btn-primary mt-6" prefetch={false}>
                                Contact us
                                <ArrowRight className="btn-arrow" aria-hidden="true" />
                            </Link>
                        </div>
                    ) : (
                        <CategoryProductGrid
                            hasCategoryImage={Boolean(category.image)}
                            products={products}
                            categorySlug={slug}
                            categoryName={category.name}
                        />
                    )}
                </div>
            </section>
        </>
    );
}
