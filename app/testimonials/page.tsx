import { getTestimonials } from "@/lib/public-data";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import PageHero from "@/components/site/PageHero";
import TestimonialsSection from "@/components/testimonials/TestimonialsSection";
import TestimonialSubmitForm from "@/components/testimonials/TestimonialSubmitForm";

export const metadata = {
    title: "Customer Testimonials",
    description:
        "Read reviews from fleet operators and business owners, and share your experience with Al Nasir Motors Pakistan.",
};

interface TestimonialsPageProps {
    searchParams?: Promise<{
        success?: string;
        error?: string;
    }>;
}

const errorMessages: Record<string, string> = {
    submit: "Unable to submit your review. Please try again.",
    server: "Something went wrong. Please try again later.",
};

export default async function TestimonialsPage({ searchParams }: TestimonialsPageProps) {
    const resolved = searchParams ? await searchParams : undefined;
    const initialSuccess = resolved?.success === "1";
    const errorKey = resolved?.error?.trim();
    const initialError =
        errorKey && errorKey !== "1"
            ? errorMessages[errorKey] || decodeURIComponent(errorKey)
            : null;

    const [testimonials, { testimonials: header }, { review }] = await Promise.all([
        getTestimonials().catch(() => []),
        getSiteContent("pageHeaders"),
        getSiteContent("messages"),
    ]);

    return (
        <>
            <PageHero title={header.title} text={header.text} />

            <TestimonialsSection items={testimonials} showViewAll={false} className="py-8 md:py-10" />

            <section id="share-review" className="scroll-mt-24 border-t border-border bg-tint section-sm">
                <div className="container max-w-2xl">
                    <TestimonialSubmitForm copy={review} initialSuccess={initialSuccess} initialError={initialError} />
                </div>
            </section>
        </>
    );
}
