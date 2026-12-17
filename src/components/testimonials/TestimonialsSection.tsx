import Link from "next/link";
import { ArrowRight, Star } from "@/components/site/icons";
import type { Testimonial } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

interface TestimonialsSectionProps {
    items: Testimonial[];
    variant?: "default" | "home";
    showViewAll?: boolean;
    className?: string;
    /** Heading above the quotes. Without it the section has no visible heading. */
    title?: string;
    text?: string;
}

/** Some saved entries already carry their own quotation marks. */
const stripQuotes = (value: string) => value.replace(/^[\s"'\u201C\u201D\u2018\u2019\u00AB\u00BB]+|[\s"'\u201C\u201D\u2018\u2019\u00AB\u00BB]+$/g, "");

function Stars({ rating }: { rating: number | null }) {
    if (!rating) return null;
    return (
        <div className="flex gap-0.5" role="img" aria-label={`Rated ${rating} out of 5`}>
            {[1, 2, 3, 4, 5].map((value) => (
                <Star
                    key={value}
                    className={cn("h-4 w-4", value <= rating ? "fill-kama-gold text-kama-gold" : "text-border")}
                    aria-hidden="true"
                />
            ))}
        </div>
    );
}

function Quote({ item, large }: { item: Testimonial; large: boolean }) {
    const subtitle = [item.customer_title, item.company].filter(Boolean).join(", ");
    return (
        <figure className="flex h-full flex-col border-t-2 border-ink pt-5">
            <Stars rating={item.rating} />
            <blockquote
                className={cn(
                    "mt-3 flex-1 whitespace-pre-line break-words text-pretty leading-[1.55]",
                    large ? "text-base" : "text-[0.9375rem]"
                )}
            >
                <p>{stripQuotes(item.content)}</p>
            </blockquote>
            <figcaption className="mt-4 border-t border-border pt-3">
                <p className="title-sm">{item.customer_name}</p>
                {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
            </figcaption>
        </figure>
    );
}

export default function TestimonialsSection({
    items,
    variant = "default",
    showViewAll = true,
    className,
    title,
    text,
}: TestimonialsSectionProps) {
    if (items.length === 0) return null;

    const isHome = variant === "home";
    const shown = isHome ? items.slice(0, 3) : items;
    const count = shown.length;

    return (
        <section
            id={isHome ? "customer-testimonials" : undefined}
            className={cn("section bg-white", className)}
            aria-labelledby={title ? "testimonials-heading" : undefined}
            aria-label={title ? undefined : "Testimonials"}
        >
            <div className="container">
                {(title || text) && (
                    <div className="mb-8 max-w-3xl md:mb-10">
                        {title && (
                            <h2 id="testimonials-heading" data-words className="display title-lg">
                                {title}
                            </h2>
                        )}
                        {text && <p className="lede mt-4">{text}</p>}
                    </div>
                )}

                <div
                    data-rise
                    className={cn(
                        "grid gap-x-8 gap-y-8",
                        count === 1 && "mx-auto max-w-3xl",
                        count === 2 && "md:grid-cols-2",
                        count >= 3 && "md:grid-cols-2 lg:grid-cols-3"
                    )}
                >
                    {shown.map((item) => (
                        <Quote key={item.id} item={item} large={count === 1} />
                    ))}
                </div>

                {showViewAll && (
                    <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                        <Link href="/testimonials" prefetch={false} className="btn btn-primary">
                            View all testimonials
                            <ArrowRight className="btn-arrow" aria-hidden="true" />
                        </Link>
                        <Link href="/testimonials#share-review" prefetch={false} className="btn btn-outline">
                            Share your experience
                        </Link>
                    </div>
                )}
            </div>
        </section>
    );
}
