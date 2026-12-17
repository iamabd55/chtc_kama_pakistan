import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "@/components/site/icons";
import type { Product } from "@/lib/supabase/types";
import { getStorageUrl } from "@/lib/supabase/storage";

export const BRAND_LABELS: Record<string, string> = {
    kama: "Kama",
    kinwin: "Kinwin",
    chtc: "CHTC",
    joylong: "Joylong",
};

export const productGridClass = "grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3";

// Share image, title, metadata, excerpt and footer tracks through the motion wrapper.
export const productGridItemClass = "min-w-0 md:row-span-5 md:grid md:grid-rows-subgrid md:gap-y-0 md:[&>article]:row-span-5 md:[&>article]:grid-rows-subgrid";

export type GridProduct = Pick<Product,
    "id" | "name" | "slug" | "brand" | "category_id" | "thumbnail" |
    "short_description" | "model_year" | "is_featured" | "created_at"
>;

interface ProductCardProps {
    product: Pick<Product, "name" | "brand" | "thumbnail" | "short_description" | "model_year" | "is_featured">;
    href: string;
    gridIndex?: number;
    categoryName?: string | null;
    /** Extra control in the footer, such as the compare toggle. Sits outside the link. */
    action?: ReactNode;
}

export default function ProductCard({ product, href, categoryName, action, gridIndex }: ProductCardProps) {
    return (
        <article className="panel group relative grid h-full min-w-0 grid-rows-[auto_auto_auto_1fr_auto] overflow-hidden transition-[border-color,box-shadow] duration-200 focus-within:border-primary hover:border-primary hover:shadow-[0_20px_40px_-28px_hsl(var(--kama-blue-dark)/0.6)]">
            {/* Photos are often full brochure sheets, so they are never cropped. */}
            <div className="relative aspect-video w-full border-b border-border bg-white">
                <Image
                    src={getStorageUrl(product.thumbnail)}
                    alt=""
                    fill
                    className="object-contain p-2"
                    sizes="(max-width: 767px) 68vw, (max-width: 1023px) 34vw, 280px"
                    loading={gridIndex !== undefined && gridIndex < 3 ? "eager" : "lazy"}
                    fetchPriority={gridIndex === 0 ? "high" : undefined}
                />
            </div>
            <h3 className="display title-md wrap-anywhere px-5 pt-5">
                <Link href={href} prefetch={false} className="outline-none after:absolute after:inset-0 after:rounded-[8px] focus-visible:after:ring-2 focus-visible:after:ring-primary">
                    {product.name}
                </Link>
            </h3>
            <div className="flex flex-wrap items-center gap-2 px-5 pt-2 text-sm text-muted-foreground">
                <span className="wrap-anywhere">
                    {[BRAND_LABELS[product.brand] ?? product.brand, categoryName, product.model_year].filter(Boolean).join(" · ")}
                </span>
                {product.is_featured && <span className="tag bg-kama-gold-dark px-2 py-0.5 text-white">Featured</span>}
            </div>
            <div className="px-5 pb-5 pt-4">
                {product.short_description && (
                    <p className="line-clamp-2 wrap-anywhere text-[0.9375rem] leading-6 text-muted-foreground">{product.short_description}</p>
                )}
            </div>
            <div className="mx-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pb-5 pt-4">
                <span className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary" aria-hidden="true">
                    View details
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
                {action && <div className="relative z-10">{action}</div>}
            </div>
        </article>
    );
}

export function ProductCardSkeleton({ compare = false }: { compare?: boolean }) {
    return (
        <div className="panel overflow-hidden" aria-hidden="true">
            <div className="skeleton aspect-video w-full rounded-none" />
            <div className="p-5">
                <div className="skeleton h-7 w-2/3" />
                <div className="skeleton mt-2 h-5 w-3/4" />
                <div className="skeleton mt-4 h-5" />
                <div className="skeleton mt-2 h-5 w-5/6" />
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                    <div className="skeleton my-3 h-5 w-24" />
                    {compare && <div className="skeleton h-11 w-28" />}
                </div>
            </div>
        </div>
    );
}
