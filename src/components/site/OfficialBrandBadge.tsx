import Image from "next/image";
import { cn } from "@/lib/utils";

/** Brands whose vehicles carry an "Official" badge, with a tightly cropped logo in public/images. */
const OFFICIAL_BRANDS: Record<string, { logo: string; label: string }> = {
    kama: { logo: "/images/kama-badge.webp", label: "KAMA" },
};

export function isOfficialBrand(brand: string | null | undefined): boolean {
    return Boolean(brand && OFFICIAL_BRANDS[brand]);
}

interface OfficialBrandBadgeProps {
    brand: string | null | undefined;
    /** "overlay" sits on top of a photo; "inline" sits in running text such as a page header. */
    variant?: "overlay" | "inline";
    className?: string;
}

/** Shows the brand logo with "Official KAMA product", so buyers can see the vehicle is genuine. */
export default function OfficialBrandBadge({ brand, variant = "inline", className }: OfficialBrandBadgeProps) {
    const official = brand ? OFFICIAL_BRANDS[brand] : undefined;
    if (!official) return null;

    return (
        <span
            className={cn(
                "inline-flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-sm font-semibold text-kama-blue-dark",
                variant === "overlay" ? "shadow-md" : "border border-border",
                className
            )}
        >
            <Image src={official.logo} alt={`${official.label} logo`} width={28} height={28} className="h-7 w-7 shrink-0" />
            Official {official.label} product
        </span>
    );
}
