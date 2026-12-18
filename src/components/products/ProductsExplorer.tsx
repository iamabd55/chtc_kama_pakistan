"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search, SlidersHorizontal, X, GitCompareArrows, Trash2, Check, Plus } from "@/components/site/icons";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import type { Category } from "@/lib/supabase/types";
import ProductCard, { BRAND_LABELS, type GridProduct, productGridClass, productGridItemClass } from "@/components/site/ProductCard";
import { ITEMS_PER_PAGE, pageButtons } from "./pagination";
import { pinRank } from "@/lib/spotlight";

type SortOption = "featured" | "name-asc" | "name-desc" | "newest";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
    { value: "featured", label: "Featured First" },
    { value: "name-asc", label: "Name A - Z" },
    { value: "name-desc", label: "Name Z - A" },
    { value: "newest", label: "Newest Added" },
];

interface ProductsExplorerProps {
    categories: Pick<Category, "id" | "name" | "slug">[];
    products: (GridProduct & { category?: Pick<Category, "name"> | null })[];
}

const subscribe = () => () => {};

// Mount after hydration so Next tracks query-only navigations without opting the grid out of SSR.
function QueryListener({ onChange }: { onChange: (query: string) => void }) {
    const query = useSearchParams().get("q") ?? "";
    const previous = useRef("");
    useEffect(() => {
        if (query === previous.current) return;
        previous.current = query;
        onChange(query);
    }, [query, onChange]);
    return null;
}

export default function ProductsExplorer({ categories, products }: ProductsExplorerProps) {
    const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
    const reduce = useReducedMotion();
    const [activeCategory, setActiveCategory] = useState<string>("all");
    const [activeBrand, setActiveBrand] = useState<string>("all");
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<SortOption>("featured");

    const [page, setPage] = useState(1);
    const [showFilters, setShowFilters] = useState(false);
    const [compareIds, setCompareIds] = useState<string[]>([]);

    const toggleCompare = (id: string) => {
        setCompareIds((prev) => {
            if (prev.includes(id)) return prev.filter((item) => item !== id);
            if (prev.length >= 3) return prev;
            return [...prev, id];
        });
    };

    // Derive available brands from products
    const brands = useMemo(() => {
        const set = new Set(products.map((p) => p.brand));
        return Array.from(set).sort();
    }, [products]);

    const categoriesById = useMemo(() => {
        return new Map(categories.map((category) => [category.id, category]));
    }, [categories]);

    const categoryCounts = useMemo(() => {
        const counts = new Map<string, number>();
        for (const product of products) {
            if (!product.category_id) continue;
            counts.set(product.category_id, (counts.get(product.category_id) ?? 0) + 1);
        }
        return counts;
    }, [products]);

    // Filter + sort
    const filtered = useMemo(() => {
        let result = products;

        if (activeCategory !== "all") {
            result = result.filter((p) => p.category_id === activeCategory);
        }
        if (activeBrand !== "all") {
            result = result.filter((p) => p.brand === activeBrand);
        }
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(
                (p) =>
                    p.name.toLowerCase().includes(q) ||
                    p.brand.toLowerCase().includes(q) ||
                    (p.short_description?.toLowerCase().includes(q) ?? false) ||
                    (p.category?.name.toLowerCase().includes(q) ?? false)
            );
        }

        // Sort
        result = [...result].sort((a, b) => {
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

        return result;
    }, [products, activeCategory, activeBrand, search, sort]);

    // Pagination
    const totalPages = useMemo(() => Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE)), [filtered.length]);
    const safeCurrentPage = useMemo(() => Math.min(page, totalPages), [page, totalPages]);
    const paginated = useMemo(
        () => filtered.slice((safeCurrentPage - 1) * ITEMS_PER_PAGE, safeCurrentPage * ITEMS_PER_PAGE),
        [filtered, safeCurrentPage]
    );

    // Reset page when filters change
    const handleCategoryChange = (id: string) => {
        setActiveCategory(id);
        setPage(1);
    };
    const handleBrandChange = (brand: string) => {
        setActiveBrand(brand);
        setPage(1);
    };
    const handleSearchChange = useCallback((val: string) => {
        setSearch(val);
        setPage(1);
    }, []);
    const handleSortChange = (val: SortOption) => {
        setSort(val);
        setPage(1);
    };

    const clearAllFilters = () => {
        setActiveCategory("all");
        setActiveBrand("all");
        setSearch("");
        setSort("featured");
        setPage(1);
    };

    const hasActiveFilters = useMemo(
        () => activeCategory !== "all" || activeBrand !== "all" || search.trim() !== "",
        [activeCategory, activeBrand, search]
    );

    // Find category slug for product link
    const getCategorySlug = useMemo(() => {
        return (product: GridProduct) => categoriesById.get(product.category_id)?.slug ?? "";
    }, [categoriesById]);

    const compareHref = `/products/compare?ids=${encodeURIComponent(compareIds.join(","))}`;
    const dur = reduce ? 0 : 0.25;

    return (
        <>
            {hydrated && <QueryListener onChange={handleSearchChange} />}
            <section className="section-sm pt-8 md:pt-10">
                <div className="container">
                    <div className="space-y-5">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:grid-cols-[minmax(0,1fr)_14rem] md:gap-4">
                            <div className="relative col-span-2 md:col-span-1">
                                <label htmlFor="product-search" className="sr-only">Search vehicles</label>
                                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                                <input
                                    id="product-search"
                                    type="search"
                                    value={search}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    placeholder="Search vehicles"
                                    className="field pl-11 pr-11"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => handleSearchChange("")}
                                        aria-label="Clear search"
                                        className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                )}
                            </div>
                            <div className="min-w-0">
                                <label htmlFor="product-sort" className="sr-only">Sort by</label>
                                <select id="product-sort" value={sort} onChange={(e) => handleSortChange(e.target.value as SortOption)} className="field pl-3">
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFilters(!showFilters)}
                                aria-expanded={showFilters}
                                aria-controls="product-filters"
                                className="btn btn-outline px-2 text-sm md:hidden"
                            >
                                <SlidersHorizontal aria-hidden="true" />
                                Filters{hasActiveFilters ? " (active)" : ""}
                            </button>
                        </div>

                        <div id="product-filters" className={`flex-col gap-4 md:flex ${showFilters ? "flex" : "hidden"}`}>
                            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category">
                                <span aria-hidden="true" className="w-full text-sm font-semibold md:w-20">Category</span>
                                <button type="button" className="chip min-h-11 px-3" aria-pressed={activeCategory === "all"} onClick={() => handleCategoryChange("all")}>
                                    All categories
                                </button>
                                {categories.map((cat) => (
                                    <button key={cat.id} type="button" className="chip min-h-11 px-3" aria-pressed={activeCategory === cat.id} onClick={() => handleCategoryChange(cat.id)}>
                                        {cat.name}
                                        <span className="opacity-70">{categoryCounts.get(cat.id) ?? 0}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Brand">
                                <span aria-hidden="true" className="w-full text-sm font-semibold md:w-20">Brand</span>
                                <button type="button" className="chip min-h-11 px-3 aria-[pressed=false]:bg-tint aria-[pressed=false]:text-kama-blue-dark" aria-pressed={activeBrand === "all"} onClick={() => handleBrandChange("all")}>
                                    All brands
                                </button>
                                {brands.map((brand) => (
                                    <button key={brand} type="button" className="chip min-h-11 px-3 aria-[pressed=false]:bg-tint aria-[pressed=false]:text-kama-blue-dark" aria-pressed={activeBrand === brand} onClick={() => handleBrandChange(brand)}>
                                        {BRAND_LABELS[brand] ?? brand}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mb-4 mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground" aria-live="polite">
                        <span>
                            {filtered.length} vehicle{filtered.length !== 1 ? "s" : ""}{hasActiveFilters ? " found" : ""}
                        </span>
                        {hasActiveFilters && (
                            <button type="button" onClick={clearAllFilters} className="link -my-3 min-h-11">
                                Clear all filters
                            </button>
                        )}
                        <span className="w-full md:ml-auto md:w-auto">Select up to 3 vehicles to compare</span>
                    </div>

                    {paginated.length === 0 ? (
                        <div className="border-t border-border py-10 text-center">
                            <h2 className="display title-md">No vehicles found</h2>
                            <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                                Try adjusting your search or filters to find what you are looking for.
                            </p>
                            <button type="button" onClick={clearAllFilters} className="btn btn-primary mt-6">
                                Reset filters
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className={productGridClass}>
                                <AnimatePresence mode="popLayout" initial={false}>
                                    {paginated.map((product, index) => {
                                        const selected = compareIds.includes(product.id);
                                        const full = compareIds.length >= 3 && !selected;
                                        return (
                                            <motion.div
                                                key={product.id}
                                                className={productGridItemClass}
                                                layout={!reduce}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: dur }}
                                            >
                                                <ProductCard
                                                    gridIndex={index}
                                                    product={product}
                                                    href={`/products/${getCategorySlug(product)}/${product.slug}`}
                                                    categoryName={product.category?.name ?? categoriesById.get(product.category_id)?.name}
                                                    action={
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleCompare(product.id)}
                                                            aria-pressed={selected}
                                                            aria-label={`Compare ${product.name}`}
                                                            disabled={full}
                                                            className="chip min-h-11 gap-1 px-3 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                                                            {selected ? "Selected" : "Compare"}
                                                        </button>
                                                    }
                                                />
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>

                            {totalPages > 1 && (
                                <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
                                    <button
                                        type="button"
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={safeCurrentPage <= 1}
                                        className="chip min-h-11 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Previous
                                    </button>
                                    {pageButtons(safeCurrentPage, totalPages).map((num, index) => num === null ? (
                                        <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">...</span>
                                    ) : (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() => setPage(num)}
                                            className="chip min-h-11 min-w-11 justify-center px-0"
                                            aria-pressed={safeCurrentPage === num}
                                            aria-current={safeCurrentPage === num ? "page" : undefined}
                                            aria-label={`Page ${num}`}
                                        >
                                            {num}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={safeCurrentPage >= totalPages}
                                        className="chip min-h-11 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Next
                                    </button>
                                </nav>
                            )}

                            <p className="mt-4 text-center text-sm text-muted-foreground">
                                Showing {(safeCurrentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(safeCurrentPage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} vehicles
                            </p>
                        </>
                    )}
                </div>
            </section>

            {/* Right edge stays clear of the fixed WhatsApp button. */}
            <div className="pointer-events-none fixed bottom-5 left-4 right-24 z-40 sm:left-1/2 sm:right-auto sm:w-[min(36rem,calc(100vw-12rem))] sm:-translate-x-1/2">
                <AnimatePresence>
                    {compareIds.length > 0 && (
                        <motion.div
                            initial={reduce ? false : { y: 24, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }}
                            transition={{ duration: dur }}
                            className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-[8px] border border-border bg-white p-2 sm:pl-4"
                        >
                            <p className="w-full text-center text-sm font-semibold sm:flex-1 sm:text-left" role="status">
                                {compareIds.length} selected, {compareIds.length === 1 ? "pick 1 more" : "ready to compare"}
                            </p>
                            <button
                                type="button"
                                onClick={() => setCompareIds([])}
                                aria-label="Clear selection"
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-primary hover:bg-tint"
                            >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                            {compareIds.length >= 2 ? (
                                <Link href={compareHref} prefetch={false} className="btn btn-primary min-h-11 shrink-0 px-4">
                                    <GitCompareArrows aria-hidden="true" />
                                    Compare
                                </Link>
                            ) : (
                                <span aria-disabled="true" className="btn btn-primary min-h-11 shrink-0 px-4 opacity-50">
                                    <GitCompareArrows aria-hidden="true" />
                                    Compare
                                </span>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </>
    );
}
