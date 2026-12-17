import Image from "next/image";
import { getStorageUrl } from "@/lib/supabase/storage";

const resolve = (logo: string) => (logo.startsWith("/") ? logo : getStorageUrl(logo));

interface BrandLogoProps {
    logo: string;
    name: string;
    className?: string;
    sizes?: string;
    lead?: boolean;
}

/** Brand logos sit on white; Kinwin's artwork has a white background of its own. */
export function BrandLogo({
    logo,
    name,
    className = "h-16 w-40",
    sizes = "(max-width: 767px) 128px, 160px",
    lead = false,
}: BrandLogoProps) {
    if (!logo) return null;
    return (
        <div className={`relative shrink-0 rounded-[8px] border border-border bg-white ${className}`}>
            <Image
                src={resolve(logo)}
                alt={`${name} logo`}
                fill
                sizes={sizes}
                loading={lead ? "eager" : "lazy"}
                fetchPriority={lead ? "high" : undefined}
                className="object-contain p-2.5"
            />
        </div>
    );
}
