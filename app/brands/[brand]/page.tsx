import Link from "next/link";
import { ArrowRight, ExternalLink } from "@/components/site/icons";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import PageHero from "@/components/site/PageHero";
import ProductCard from "@/components/site/ProductCard";
import { BrandLogo } from "@/components/company/brandLogo";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import type { Product } from "@/lib/supabase/types";
import { buildPageMetadata } from "@/lib/seo";
import { spotlightFirst } from "@/lib/spotlight";
import { BRAND_SEO } from "@/lib/seo-copy";

export const revalidate = 60;

interface PageProps {
    params: Promise<{ brand: string }>;
}

type BrandProduct = Pick<Product, "id" | "name" | "slug" | "brand" | "thumbnail" | "short_description" | "model_year" | "is_featured"> & {
    category: { name: string; slug: string } | null;
};

type RawBrandProduct = Omit<BrandProduct, "category"> & {
    category: { name: string; slug: string } | { name: string; slug: string }[] | null;
};

export async function generateStaticParams() {
    const { items } = await getSiteContent("brands");
    return items.map((item) => ({ brand: item.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { brand } = await params;
    const { items } = await getSiteContent("brands");
    const config = items.find((item) => item.slug === brand);
    if (!config) return { title: "Brand not found" };

    const seo = BRAND_SEO[brand];
    return buildPageMetadata({
        title: seo?.title ?? `${config.title || config.name} - CHTC brands Pakistan`,
        description: seo?.description ?? (config.intro || config.summary),
        path: `/brands/${brand}`,
        imageAlt: `${config.name} commercial vehicles by Al Nasir Motors Pakistan`,
    });
}

export default async function BrandDetailPage({ params }: PageProps) {
    const { brand } = await params;
    const [{ items }, global, { emptyBrand }] = await Promise.all([
        getSiteContent("brands"),
        getSiteContent("global"),
        getSiteContent("messages"),
    ]);
    const config = items.find((item) => item.slug === brand);
    if (!config) notFound();

    // Joylong sells through its own site, so its products are never listed here.
    let products: BrandProduct[] = [];
    if (brand !== "joylong") {
        const { data } = await createPublicServerClient()
            .from("products")
            .select("id, name, slug, brand, thumbnail, short_description, model_year, is_featured, category:categories(name, slug)")
            .eq("is_active", true)
            .eq("brand", brand)
            .order("is_featured", { ascending: false })
            .order("created_at", { ascending: false });
        products = spotlightFirst(((data ?? []) as RawBrandProduct[]).map((product) => ({
            ...product,
            category: Array.isArray(product.category) ? (product.category[0] ?? null) : (product.category ?? null),
        })));
    }

    const officialUrl = config.officialUrl.trim();
    const officialOnly = officialUrl !== "" && products.length === 0;
    const title = config.title || config.name;
    const highlights = config.highlights.filter((item) => item.trim() !== "");

    const officialLink = (className: string, label: string) => (
        <a href={officialUrl} target="_blank" rel="noopener noreferrer" className={className}>
            {label}
            <ExternalLink aria-hidden="true" />
        </a>
    );

    return (
        <>
            <PageHero
                title={title}
                text={config.intro}
                back={{ href: "/brands", label: "All brands" }}
                aside={config.logo ? (
                    <BrandLogo
                        logo={config.logo}
                        name={config.name}
                        className="h-20 w-48 lg:ml-auto lg:h-32 lg:w-72"
                        sizes="(max-width: 1023px) 192px, 288px"
                        lead
                    />
                ) : undefined}
                meta={products.length > 0 ? <span>{products.length} {products.length === 1 ? "model" : "models"}</span> : undefined}
            />

            <section className="section-sm">
                <div className="container grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
                    <div>
                        {config.summary && <p className="max-w-2xl text-base leading-relaxed">{config.summary}</p>}
                        {highlights.length > 0 && (
                            <ul className="mt-5 max-w-2xl divide-y divide-border border-y border-border">
                                {highlights.map((item) => (
                                    <li key={item} className="flex gap-3 py-2.5">
                                        <span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 bg-kama-gold" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div className="self-start">
                        <div className="flex flex-col gap-3">
                            {officialOnly ? (
                                <>
                                    {officialLink("btn btn-primary", `Visit ${config.name} official website`)}
                                    <Link href="/brands" prefetch={false} className="btn btn-outline">
                                        All brands
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <Link href="/get-quote" prefetch={false} className="btn btn-primary">
                                        {global.quoteButtonLabel}
                                        <ArrowRight className="btn-arrow" aria-hidden="true" />
                                    </Link>
                                    <Link href="/find-dealer" prefetch={false} className="btn btn-outline">
                                        {global.dealerButtonLabel}
                                    </Link>
                                    {officialUrl && officialLink("btn btn-outline", "Official website")}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {!officialOnly && (
                <section className="section-sm border-t border-border">
                    <div className="container">
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4">
                            <h2 className="display title-lg">{config.name} lineup</h2>
                            {products.length > 0 && (
                                <Link href="/products" prefetch={false} className="link inline-flex min-h-11 items-center">
                                    All products
                                </Link>
                            )}
                        </div>
                        {products.length === 0 ? (
                            <div className="panel p-6 md:p-8">
                                <h3 className="display title-md">{emptyBrand.title}</h3>
                                <p className="mt-3 max-w-2xl text-muted-foreground">
                                    {emptyBrand.text.replace("{name}", config.name)}
                                </p>
                                <Link href="/contact" prefetch={false} className="btn btn-primary mt-6">
                                    Contact sales
                                    <ArrowRight className="btn-arrow" aria-hidden="true" />
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                                {products.map((product) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        categoryName={product.category?.name}
                                        href={product.category ? `/products/${product.category.slug}/${product.slug}` : "/products"}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </section>
            )}
        </>
    );
}
