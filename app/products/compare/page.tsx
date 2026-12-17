import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight } from "@/components/site/icons";
import { getComparisonProducts } from "@/lib/public-data";
import type { Category, Product } from "@/lib/supabase/types";
import { getStorageUrl } from "@/lib/supabase/storage";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import PageHero from "@/components/site/PageHero";
import { BRAND_LABELS } from "@/components/site/ProductCard";

export const revalidate = 60;

export const metadata: Metadata = {
    title: "Compare Vehicles",
    description: "Compare specifications of Al Nasir Motors commercial vehicles side-by-side.",
};

interface ComparePageProps {
    searchParams?: Promise<{
        ids?: string;
    }>;
}

const formatLabel = (value: string) => value.replace(/_/g, " ");

export default async function ComparePage({ searchParams }: ComparePageProps) {
    const resolved = searchParams ? await searchParams : undefined;
    const ids = (resolved?.ids || "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, 3);

    const [headers, data] = await Promise.all([
        getSiteContent("pageHeaders"),
        ids.length < 2 ? [] : getComparisonProducts([...ids].sort()).catch(() => []),
    ]);

    if (ids.length < 2) {
        return (
            <>
                <PageHero title={headers.compare.title} text={headers.compare.text} back={{ href: "/products", label: "All products" }} />
                <section className="section-sm">
                    <div className="container max-w-2xl text-center">
                        <h2 className="display title-md">No vehicles selected</h2>
                        <p className="mt-3 text-muted-foreground">Choose two or three vehicles on the products page, then come back here to compare them.</p>
                        <Link href="/products" className="btn btn-primary mt-6" prefetch={false}>
                            Browse products
                            <ArrowRight className="btn-arrow" aria-hidden="true" />
                        </Link>
                    </div>
                </section>
            </>
        );
    }

    const products = (data as (Product & { category?: Category })[])
        .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

    if (products.length < 2) notFound();

    const specKeys = Array.from(
        new Set(
            products.flatMap((product) => Object.keys(product.specs || {}))
        )
    ).sort((a, b) => a.localeCompare(b));

    const rows: { key: string; label: string; values: string[] }[] = [
        { key: "model_year", label: "Model year", values: products.map((p) => (p.model_year ? String(p.model_year) : "-")) },
        { key: "short_description", label: "Description", values: products.map((p) => p.short_description || "-") },
        ...specKeys.map((key) => ({
            key: `spec-${key}`,
            label: formatLabel(key),
            values: products.map((p) => String(p.specs?.[key] ?? "-")),
        })),
    ];

    return (
        <>
            <PageHero title={headers.compare.title} text={headers.compare.text} back={{ href: "/products", label: "All products" }} />

            <section className="section-sm">
                <div className="container">
                    <p className="mb-3 text-sm text-muted-foreground">Rows with a blue tint have values that differ between vehicles.</p>
                    <div className="overflow-x-auto rounded-[8px] border border-border" tabIndex={0} role="region" aria-label="Vehicle comparison table">
                        <table className="w-full min-w-[40rem] border-collapse bg-white text-left">
                            <caption className="sr-only">Specification comparison of {products.map((p) => p.name).join(", ")}</caption>
                            <thead>
                                <tr>
                                    <th scope="col" className="sticky left-0 z-10 w-28 min-w-28 wrap-anywhere border-b border-r border-border bg-white p-3 align-bottom text-sm font-semibold md:w-52 md:p-4">
                                        Specification
                                    </th>
                                    {products.map((product) => (
                                        <th key={product.id} scope="col" className="min-w-48 md:min-w-56 border-b border-l border-border p-3 align-top font-normal first:border-l-0 md:p-4">
                                            <div className="relative mb-3 aspect-video max-h-52 w-full border border-border bg-white">
                                                <Image
                                                    src={getStorageUrl(product.thumbnail)}
                                                    alt=""
                                                    fill
                                                    sizes="(max-width: 768px) 60vw, 300px"
                                                    className="object-contain p-1"
                                                    loading="lazy"
                                                />
                                            </div>
                                            <p className="display title-sm">{product.name}</p>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {[product.category?.name, BRAND_LABELS[product.brand] ?? product.brand].filter(Boolean).join(", ")}
                                            </p>
                                            <Link href={`/get-quote?product=${product.slug}`} className="btn btn-primary mt-3 w-full" prefetch={false}>
                                                Get a quote
                                            </Link>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => {
                                    const differs = new Set(row.values).size > 1;
                                    return (
                                        <tr key={row.key} className={differs ? "bg-tint" : "bg-white"}>
                                            <th
                                                scope="row"
                                                className={`sticky left-0 z-10 border-r border-t border-border p-3 text-sm font-semibold capitalize wrap-anywhere md:p-4 ${differs ? "bg-tint" : "bg-white"}`}
                                            >
                                                {row.label}
                                            </th>
                                            {row.values.map((value, i) => (
                                                <td key={`${row.key}-${products[i].id}`} className="border-l border-t border-border p-3 text-[0.9375rem] first:border-l-0 md:p-4">
                                                    {value}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </>
    );
}
