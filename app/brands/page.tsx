import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import { BrandLogo } from "@/components/company/brandLogo";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getSiteContent } from "@/lib/supabase/siteContentServer";

export const metadata: Metadata = buildPageMetadata({
    title: "CHTC KAMA, Kinwin & Joylong Brands in Pakistan",
    description: "Explore the CHTC KAMA, Kinwin and Joylong commercial vehicle lineups available in Pakistan, from trucks and vans to buses, and request a price from Al Nasir Motors.",
    path: "/brands",
});

export const revalidate = 60;

export default async function BrandsPage() {
    const [content, headers, { data }] = await Promise.all([
        getSiteContent("brands"),
        getSiteContent("pageHeaders"),
        createPublicServerClient().from("products").select("brand").eq("is_active", true),
    ]);
    const firstLogo = content.items.find((brand) => brand.logo);
    const counts = new Map<string, number>();
    for (const row of data ?? []) counts.set(row.brand, (counts.get(row.brand) ?? 0) + 1);

    return (
        <>
            <PageHero title={headers.brands.title} text={headers.brands.text} />
            <section className="py-4 md:py-6">
                <ul className="container divide-y divide-border">
                    {content.items.map((brand) => {
                        const models = brand.slug === "joylong" ? 0 : (counts.get(brand.slug) ?? 0);
                        const external = brand.officialUrl && models === 0;
                        return (
                            <li key={brand.slug}>
                                <Link
                                    href={`/brands/${brand.slug}`}
                                    prefetch={false}
                                    className="group grid items-center gap-x-4 gap-y-3 py-5 md:grid-cols-[10rem_1fr_auto] md:gap-x-6"
                                >
                                    <BrandLogo
                                        lead={brand === firstLogo}
                                        logo={brand.logo}
                                        name={brand.name}
                                        className="h-14 w-32 md:h-16 md:w-40"
                                    />
                                    <div className="col-span-2 md:col-span-1 md:col-start-2 md:row-start-1">
                                        <h2 className="display title-md inline group-hover:text-primary">{brand.name}</h2>
                                        {models > 0 && <span className="ml-3 inline-block text-sm font-semibold text-primary">{models} {models === 1 ? "model" : "models"}</span>}
                                        {brand.intro && <p className="mt-1 max-w-2xl leading-relaxed text-muted-foreground">{brand.intro}</p>}
                                    </div>
                                    <span className="col-start-2 row-start-1 inline-flex items-center justify-self-end gap-2 font-semibold text-primary md:col-start-3">
                                        {external ? "Official website" : "View brand"}
                                        {external ? <ExternalLink className="h-4 w-4" aria-hidden="true" /> : <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </>
    );
}
