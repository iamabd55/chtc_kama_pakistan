import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import { getQuoteCategories, getQuoteProducts } from "@/lib/public-data";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import PageHero from "@/components/site/PageHero";
import FormStatus from "@/components/site/FormStatus";

export const metadata: Metadata = buildPageMetadata({
    title: "Get a Price Quote",
    description: "Request a price quote for any Al Nasir Motors commercial vehicle in Pakistan, including KAMA trucks and vans, EV trucks and buses. Our team replies with current pricing.",
    path: "/get-quote",
});

export const revalidate = 60;

interface GetQuotePageProps {
    searchParams?: Promise<{
        submitted?: string;
        error?: string;
        product?: string;
        ref?: string;
    }>;
}

export default async function GetQuotePage({ searchParams }: GetQuotePageProps) {
    const resolved = searchParams ? await searchParams : undefined;
    const isSubmitted = resolved?.submitted === "1";
    const errorCode = resolved?.error?.trim() ?? "";
    const inquiryReference = resolved?.ref?.trim() ?? "";
    const hasError = Boolean(errorCode);
    const errorMessage = (() => {
        switch (errorCode) {
            case "missing_fields":
                return "Please fill all required fields before submitting.";
            case "invalid_phone":
                return "Please enter a valid Pakistani mobile number (e.g., 03XXXXXXXXX or +92XXXXXXXXXX).";
            case "invalid_email":
                return "Please enter a valid email address.";
            case "supabase":
                return "We could not save your request right now. Please try again in a moment.";
            case "server":
                return "A server error occurred while submitting your request. Please try again.";
            default:
                return "We could not submit your quote request right now. Please try again.";
        }
    })();
    const requestedProduct = resolved?.product?.trim() ?? "";
    const [headers, { quote: copy }, categories, products] = await Promise.all([
        getSiteContent("pageHeaders"),
        getSiteContent("messages"),
        getQuoteCategories().catch(() => []),
        getQuoteProducts().catch(() => []),
    ]);
    const preselectedProductId =
        products.find((product) => product.slug === requestedProduct)?.id ?? "";

    return (
        <>
            <PageHero title={headers.quote.title} text={headers.quote.text} />

            <section className="section-sm pt-6 md:pt-8">
                <div className="container grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-10">
                    <div className="panel min-w-0 p-4 md:p-6">
                        <div className="mb-6 space-y-4 empty:hidden">
                            {isSubmitted && (
                                <FormStatus kind="success" title="Your quote request has been submitted.">
                                    {inquiryReference && <p className="font-semibold">Reference: {inquiryReference}</p>}
                                    <Link
                                        href={`/track-inquiry${inquiryReference ? `?ref=${encodeURIComponent(inquiryReference)}` : ""}`}
                                        className="link inline-flex min-h-11 items-center"
                                    >
                                        Open tracker
                                    </Link>
                                </FormStatus>
                            )}
                            {hasError && <FormStatus kind="error" title={errorMessage} />}
                        </div>

                        <h2 data-words className="display title-md">{copy.formTitle}</h2>
                        <p className="mb-4 mt-2 text-[0.9375rem] text-muted-foreground">
                            {copy.formText}
                        </p>

                        <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" method="post" action="/api/inquiries/quote">
                            {requestedProduct && <input type="hidden" name="requested_product_slug" value={requestedProduct} />}

                            <div>
                                <label htmlFor="gq-full_name" className="field-label">Full name *</label>
                                <input id="gq-full_name" name="full_name" type="text" autoComplete="name" required className="field" />
                            </div>
                            <div>
                                <label htmlFor="gq-company_name" className="field-label">Company name</label>
                                <input id="gq-company_name" name="company_name" type="text" autoComplete="organization" className="field" />
                            </div>
                            <div>
                                <label htmlFor="gq-email" className="field-label">Email *</label>
                                <input id="gq-email" name="email" type="email" autoComplete="email" required className="field" />
                            </div>
                            <div>
                                <label htmlFor="gq-phone" className="field-label">Phone *</label>
                                <input id="gq-phone" name="phone" type="tel" autoComplete="tel" required className="field" />
                            </div>
                            <div>
                                <label htmlFor="gq-city" className="field-label">City or province *</label>
                                <input id="gq-city" name="city" type="text" autoComplete="address-level2" required className="field" />
                            </div>
                            <div>
                                <label htmlFor="gq-request_type" className="field-label">Request type *</label>
                                <select id="gq-request_type" name="request_type" required className="field" defaultValue="quote">
                                    <option value="quote">Quote request</option>
                                    <option value="brochure">Brochure request</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="gq-vehicle_category" className="field-label">Vehicle category *</label>
                                <select id="gq-vehicle_category" name="vehicle_category" required className="field" defaultValue="">
                                    <option value="" disabled>Select a category</option>
                                    {categories.map((category) => (
                                        <option key={category.id} value={category.name}>
                                            {category.name}
                                        </option>
                                    ))}
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="gq-selected_product_id" className="field-label">Product (optional)</label>
                                <select id="gq-selected_product_id" name="selected_product_id" className="field" defaultValue={preselectedProductId}>
                                    <option value="">Select a product</option>
                                    {products.map((product) => (
                                        <option key={product.id} value={product.id}>
                                            {product.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="sm:col-span-2">
                                <label htmlFor="gq-requirements" className="field-label">Additional requirements</label>
                                <textarea id="gq-requirements" name="requirements" rows={3} className="field" />
                            </div>
                            <div className="sm:col-span-2">
                                <button type="submit" className="btn btn-primary w-full sm:w-auto">
                                    Submit request
                                    <ArrowRight className="btn-arrow" aria-hidden="true" />
                                </button>
                            </div>
                        </form>
                    </div>

                    <aside className="min-w-0 lg:pt-6">
                        <h2 className="display title-md">{copy.trackTitle}</h2>
                        <p className="mt-2 text-[0.9375rem] text-muted-foreground">
                            {copy.trackText}
                        </p>
                        <ol className="mt-5 divide-y divide-border border-y border-border">
                            {copy.steps.map((step, i) => (
                                <li key={step.title} className="flex gap-3 py-3">
                                    <span className="display title-sm w-6 shrink-0 text-primary" aria-hidden="true">{i + 1}</span>
                                    <div>
                                        <p className="font-semibold">{step.title}</p>
                                        <p className="text-[0.9375rem] text-muted-foreground">{step.text}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <Link href="/track-inquiry" className="btn btn-outline mt-5 w-full sm:w-auto">
                            Open tracker
                            <ArrowRight className="btn-arrow" aria-hidden="true" />
                        </Link>
                    </aside>
                </div>
            </section>
        </>
    );
}
