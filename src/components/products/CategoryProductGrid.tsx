"use client";

import { useState, useMemo } from "react";
import { Search, X } from "@/components/site/icons";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import ProductCard, { type GridProduct, productGridClass, productGridItemClass } from "@/components/site/ProductCard";
import { pinRank } from "@/lib/spotlight";

type SortOption = "featured" | "name-asc" | "name-desc" | "newest";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
    { value: "featured", label: "Featured first" },
    { value: "name-asc", label: "Name A to Z" },
    { value: "name-desc", label: "Name Z to A" },
    { value: "newest", label: "Newest added" },
];

interface CategoryProductGridProps {
    products: GridProduct[];
    categorySlug: string;
    categoryName?: string;
    hasCategoryImage: boolean;
}

export default function CategoryProductGrid({ products, categorySlug, categoryName, hasCategoryImage }: CategoryProductGridProps) {
    const reduce = useReducedMotion();
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<SortOption>("featured");

    const filtered = useMemo(() => {
        let result = products;

        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(
                (p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.brand.toLowerCase().includes(q) ||
                    (p.short_description?.toLowerCase().includes(q) ?? false)
            );
        }

        return [...result].sort((a, b) => {
            switch (sort) {
                case "featured":
                    if (pinRank(a.slug) !== pinRank(b.slug)) return pinRank(a.slug) < pinRank(b.slug) ? -1 : 1;
                    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
                    return a.name.localeCompare(b.name, "en");
                case "name-asc":
                    return a.name.localeCompare(b.name, "en");
                case "name-desc":
                    return b.name.localeCompare(a.name, "en");
                case "newest":
                    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                default:
                    return 0;
            }
        });
    }, [products, search, sort]);

    return (
        <>
            {products.length > 1 && (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_14rem] md:gap-4">
                    <div className="relative">
                        <label htmlFor="category-search" className="sr-only">Search in this category</label>
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <input
                            id="category-search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search in this category"
                            className="field pl-11 pr-11"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    <div>
                        <label htmlFor="category-sort" className="sr-only">Sort by</label>
                        <select id="category-sort" value={sort} onChange={(e) => setSort(e.target.value as SortOption)} className="field">
                            {SORT_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {products.length > 1 && (
                <div className="mb-4 mt-8 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-sm text-muted-foreground" aria-live="polite">
                    <span>{filtered.length} result{filtered.length !== 1 ? "s" : ""} found</span>
                    {search && (
                        <button type="button" onClick={() => setSearch("")} className="link -my-3 min-h-11">
                            Clear all filters
                        </button>
                    )}
                </div>
            )}

            {filtered.length === 0 ? (
                <div className="border-t border-border py-10 text-center">
                    <h3 className="display title-md">No matches found</h3>
                    <p className="mt-2 text-muted-foreground">Try a different search term.</p>
                </div>
            ) : (
                <div className={productGridClass}>
                    <AnimatePresence mode="popLayout" initial={false}>
                        {filtered.map((product, index) => (
                            <motion.div
                                key={product.id}
                                className={productGridItemClass}
                                layout={!reduce}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: reduce ? 0 : 0.25 }}
                            >
                                <ProductCard
                                    product={product}
                                    href={`/products/${categorySlug}/${product.slug}`}
                                    categoryName={categoryName}
                                    gridIndex={hasCategoryImage ? undefined : index}
                                />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </>
    );
}
