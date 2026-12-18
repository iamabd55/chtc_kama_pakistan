import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import ContentIcon from "@/components/site/ContentIcon";
import FormStatus from "@/components/site/FormStatus";
import { getSiteContent } from "@/lib/supabase/siteContentServer";

interface AfterSalesPageProps {
    searchParams?: Promise<{ submitted?: string; error?: string; ref?: string }>;
}

export const metadata: Metadata = buildPageMetadata({
    title: "After-Sales Service, Parts & Warranty",
    description: "Genuine spare parts, scheduled maintenance, warranty claims and service appointments for Al Nasir Motors commercial vehicles across Pakistan.",
    path: "/after-sales",
});

export default async function AfterSalesPage({ searchParams }: AfterSalesPageProps) {
    const resolved = searchParams ? await searchParams : undefined;
    const isSubmitted = resolved?.submitted === "1";
    const hasError = resolved?.error === "1";
    const inquiryReference = resolved?.ref?.trim() ?? "";
    const content = await getSiteContent("afterSales");

    return (
        <>
            <PageHero title={content.title} text={content.text} />

            <section className="section-sm">
                <ul className="container grid gap-x-10 lg:grid-cols-2">
                    {content.services.map((item) => (
                        <li key={item.title} className="grid grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 border-t border-border py-4">
                            <ContentIcon name={item.icon} className="size-10 text-primary" />
                            <h2 className="title-sm">{item.title}</h2>
                            <p className="col-start-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.text}</p>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="section-sm bg-tint">
                <div className="container grid items-start gap-6 lg:grid-cols-[2fr_3fr] lg:gap-10">
                    <div className="lg:sticky lg:top-28">
                        <h2 className="display title-lg">{content.formTitle}</h2>
                        <p className="lede mt-4 max-w-md">{content.formText}</p>
                        <Link href="/track-inquiry" className="btn btn-outline mt-5">
                            Track a service request
                            <ArrowRight className="btn-arrow" aria-hidden="true" />
                        </Link>
                    </div>

                    <div className="panel min-w-0 p-4 sm:p-6">
                        {(isSubmitted || hasError) && (
                            <div className="mb-6">
                                {isSubmitted ? (
                                    <FormStatus kind="success" title="Your request has been submitted.">
                                        {inquiryReference && <p>Reference: <span className="font-semibold">{inquiryReference}</span></p>}
                                        <a href={`/track-inquiry${inquiryReference ? `?ref=${encodeURIComponent(inquiryReference)}` : ""}`} className="link">
                                            Open tracker
                                        </a>
                                    </FormStatus>
                                ) : (
                                    <FormStatus kind="error" title="We could not submit your request. Please try again." />
                                )}
                            </div>
                        )}

                        <form method="post" action="/api/inquiries/after-sales" className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="as-name" className="field-label">Full name *</label>
                                    <input id="as-name" name="full_name" type="text" required autoComplete="name" className="field" />
                                </div>
                                <div>
                                    <label htmlFor="as-phone" className="field-label">Phone number *</label>
                                    <input id="as-phone" name="phone" type="tel" required autoComplete="tel" className="field" />
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="as-email" className="field-label">Email</label>
                                    <input id="as-email" name="email" type="email" autoComplete="email" className="field" />
                                </div>
                                <div>
                                    <label htmlFor="as-city" className="field-label">City *</label>
                                    <input id="as-city" name="city" type="text" required autoComplete="address-level2" className="field" />
                                </div>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="as-type" className="field-label">Request type *</label>
                                    <select id="as-type" name="request_type" required defaultValue="" className="field">
                                        <option value="" disabled>Choose one</option>
                                        <option value="service">Service request</option>
                                        <option value="parts">Spare parts inquiry</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="as-product" className="field-label">Vehicle / model</label>
                                    <input id="as-product" name="product" type="text" className="field" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="as-message" className="field-label">Issue / parts needed</label>
                                <textarea id="as-message" name="message" rows={4} className="field" />
                            </div>
                            <button type="submit" className="btn btn-primary w-full">
                                Submit request
                                <ArrowRight className="btn-arrow" aria-hidden="true" />
                            </button>
                        </form>
                    </div>
                </div>
            </section>
        </>
    );
}
