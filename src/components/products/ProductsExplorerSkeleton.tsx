import { ProductCardSkeleton, productGridClass } from "@/components/site/ProductCard";
import { ITEMS_PER_PAGE, pageButtons } from "./pagination";

interface Props {
    total?: number;
    categories?: number;
    brands?: number;
}

export default function ProductsExplorerSkeleton({ total = ITEMS_PER_PAGE, categories = 7, brands = 3 }: Props) {
    return (
        <section aria-hidden="true" className="section-sm pt-8 md:pt-10 [@media(scripting:none)]:hidden">
            <div className="container">
                <div className="grid grid-cols-[1fr_6rem] gap-2 md:grid-cols-[minmax(0,1fr)_14rem] md:gap-4">
                    <div className="skeleton col-span-2 h-11 md:col-span-1" />
                    <div className="skeleton h-11" />
                    <div className="skeleton h-11 md:hidden" />
                </div>
                <div className="mt-5 hidden space-y-4 md:block">
                    {[categories + 1, brands + 1].map((count, row) => (
                        <div key={row} className="flex flex-wrap items-center gap-2">
                            <div className="skeleton h-5 w-20" />
                            {Array.from({ length: count }, (_, i) => (
                                <div key={i} className="skeleton h-11 w-28" />
                            ))}
                        </div>
                    ))}
                </div>
                <div className="mb-4 mt-8 flex flex-col gap-2 border-t border-border pt-4 md:flex-row md:justify-between">
                    <div className="skeleton h-5 w-24" />
                    <div className="skeleton h-5 w-56" />
                </div>
                <div className={productGridClass}>
                    {Array.from({ length: Math.min(total, ITEMS_PER_PAGE) }, (_, i) => (
                        <ProductCardSkeleton key={i} compare />
                    ))}
                </div>
                {total > ITEMS_PER_PAGE && (
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                        <div className="skeleton h-11 w-24" />
                        {pageButtons(1, Math.ceil(total / ITEMS_PER_PAGE)).map((page, index) => (
                            <div key={index} className={page ? "skeleton h-11 w-11" : "w-5"} />
                        ))}
                        <div className="skeleton h-11 w-16" />
                    </div>
                )}
                {total > 0 ? <div className="skeleton mx-auto mt-4 h-5 w-48" /> : <div className="h-60" />}
            </div>
        </section>
    );
}
