import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "@/components/site/icons";
import { cn } from "@/lib/utils";

interface PageHeroProps {
    title: string;
    text?: string | null;
    back?: { href: string; label: string };
    /** Small facts shown under the text, such as counts or dates. */
    meta?: ReactNode;
    /** Picture or logo on the right. Replaces the stripes. */
    aside?: ReactNode;
    /** Long titles, such as article headlines, read better one step smaller. */
    compact?: boolean;
}

export default function PageHero({ title, text, back, meta, aside, compact }: PageHeroProps) {
    return (
        <section className="relative overflow-hidden bg-tint">
            {!aside && <Stripes />}
            <div
                className={cn(
                    "container relative py-7 md:py-10",
                    aside ? "grid items-center gap-5 lg:grid-cols-[1.1fr_1fr] lg:gap-10" : "md:min-h-[11rem] md:content-center"
                )}
            >
                <div className={aside ? "min-w-0" : "md:max-w-[64%] lg:max-w-[68%]"}>
                    {back && (
                        <Link
                            href={back.href}
                            prefetch={false}
                            className="-mt-2 mb-2 inline-flex min-h-11 items-center gap-2 py-1 text-[0.9375rem] font-semibold text-primary hover:text-kama-blue-dark"
                        >
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                            {back.label}
                        </Link>
                    )}
                    <h1 className={cn("display page-title-in break-words", compact ? "title-lg" : "title-xl")}>{title}</h1>
                    {text && <p className="lede mt-3 max-w-xl">{text}</p>}
                    {meta && <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.9375rem] font-semibold">{meta}</div>}
                </div>
                {aside}
            </div>
        </section>
    );
}

/** The slanted cuts of the Kama mark, enlarged. Purely decorative. */
export function Stripes() {
    return (
        <div aria-hidden="true" className="stripes pointer-events-none absolute inset-y-0 right-0 hidden w-[28%] md:block lg:w-[34%]">
            <span className="left-[18%] w-[5%] bg-kama-gold" style={{ animationDelay: "160ms" }} />
            <span className="left-[30%] w-[12%] bg-primary" style={{ animationDelay: "80ms" }} />
            <span className="left-[50%] w-[110%] bg-kama-blue-dark" />
        </div>
    );
}
