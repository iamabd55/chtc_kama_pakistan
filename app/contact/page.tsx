import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { ArrowRight } from "@/components/site/icons";
import { getPublicSiteSettings } from "@/lib/supabase/publicSettings";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import PageHero from "@/components/site/PageHero";
import FormStatus from "@/components/site/FormStatus";

interface ContactPageProps {
    searchParams?: Promise<{
        submitted?: string;
        error?: string;
        ref?: string;
    }>;
}

const SUBJECTS: Array<[value: string, label: string]> = [
    ["product", "Product inquiry"],
    ["brochure", "Brochure request"],
    ["service", "After sales support"],
    ["dealer", "Dealer inquiry"],
    ["career", "Career inquiry"],
    ["other", "Other"],
];

const toDialable = (value: string) => value.replace(/[^+\d]/g, "");
const toWhatsAppDigits = (value: string) => value.replace(/\D/g, "");

export const metadata: Metadata = buildPageMetadata({
    title: "Contact Us",
    description: "Contact Al Nasir Motors Pakistan by phone, email, WhatsApp or our contact form for vehicle prices, dealer locations, parts and service.",
    path: "/contact",
});

export default async function ContactPage({ searchParams }: ContactPageProps) {
    const resolved = searchParams ? await searchParams : undefined;
    const isSubmitted = resolved?.submitted === "1";
    const hasError = resolved?.error === "1";
    const inquiryReference = resolved?.ref?.trim() ?? "";

    const [settings, { contact: header }, global, { contact: copy }] = await Promise.all([
        getPublicSiteSettings(),
        getSiteContent("pageHeaders"),
        getSiteContent("global"),
        getSiteContent("messages"),
    ]);

    const socialLinks = settings?.social_links && typeof settings.social_links === "object"
        ? (Object.entries(settings.social_links).filter(([, value]) => typeof value === "string" && value.trim().length > 0) as Array<[string, string]>)
        : [];

    const phone = settings?.office_phone?.trim() || "";
    const whatsapp = settings?.whatsapp_number?.trim() || "";
    const address = settings?.office_address?.trim() || "";
    const emails = Array.from(
        new Set([settings?.support_email, settings?.sales_email].map((email) => email?.trim()).filter((email): email is string => Boolean(email)))
    );
    const hours = (global.businessHours ?? []).filter((line) => line.trim().length > 0);

    const mapSrc =
        settings?.google_maps_embed?.trim() ||
        (address ? `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed` : "");

    const details: Array<{ title: string; body: React.ReactNode }> = [];
    if (phone) {
        details.push({ title: "Phone", body: <a href={`tel:${toDialable(phone)}`} className="link">{phone}</a> });
    }
    if (emails.length > 0) {
        details.push({
            title: "Email",
            body: (
                <>
                    {emails.map((email) => (
                        <a key={email} href={`mailto:${email}`} className="link block break-all">{email}</a>
                    ))}
                </>
            ),
        });
    }
    if (whatsapp) {
        details.push({
            title: "WhatsApp",
            body: (
                <a
                    href={`https://wa.me/${toWhatsAppDigits(whatsapp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link"
                >
                    {whatsapp}
                </a>
            ),
        });
    }
    if (address) {
        details.push({ title: "Office address", body: <p>{address}</p> });
    }
    if (hours.length > 0) {
        details.push({ title: "Business hours", body: <>{hours.map((line) => <p key={line}>{line}</p>)}</> });
    }
    if (socialLinks.length > 0) {
        details.push({
            title: "Social",
            body: (
                <ul className="flex flex-wrap gap-x-5 gap-y-1">
                    {socialLinks.map(([platform, url]) => (
                        <li key={platform}>
                            <a href={url} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center capitalize">
                                {platform}
                            </a>
                        </li>
                    ))}
                </ul>
            ),
        });
    }

    return (
        <>
            <PageHero title={header.title} text={header.text} />

            <section className="section-sm pt-6 md:pt-8">
                <div className="container grid grid-cols-1 gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
                    <div>
                        <h2 data-words className="display title-md">{copy.formTitle}</h2>

                        <div className="mt-4 space-y-4 empty:hidden">
                            {isSubmitted && (
                                <FormStatus kind="success" title="Thanks. Your inquiry has been submitted and our team will contact you shortly.">
                                    {inquiryReference && <p>Reference: <span className="font-semibold">{inquiryReference}</span></p>}
                                    <a
                                        href={`/track-inquiry${inquiryReference ? `?ref=${encodeURIComponent(inquiryReference)}` : ""}`}
                                        className="link inline-flex items-center gap-1.5"
                                    >
                                        Track inquiry status
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                    </a>
                                </FormStatus>
                            )}
                            {hasError && <FormStatus kind="error" title="We could not submit your inquiry right now. Please try again." />}
                        </div>

                        <form className="mt-4 space-y-4" method="post" action="/api/inquiries/contact">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="contact-full_name" className="field-label">Full name</label>
                                    <input id="contact-full_name" name="full_name" type="text" required autoComplete="name" className="field" />
                                </div>
                                <div>
                                    <label htmlFor="contact-email" className="field-label">Email address (optional)</label>
                                    <input id="contact-email" name="email" type="email" autoComplete="email" className="field" />
                                </div>
                                <div>
                                    <label htmlFor="contact-phone" className="field-label">Phone number</label>
                                    <input id="contact-phone" name="phone" type="tel" required autoComplete="tel" className="field" />
                                </div>
                                <div>
                                    <label htmlFor="contact-city" className="field-label">City</label>
                                    <input id="contact-city" name="city" type="text" required autoComplete="address-level2" className="field" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="contact-subject" className="field-label">Subject</label>
                                <select id="contact-subject" name="subject" className="field" defaultValue="other">
                                    {SUBJECTS.map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="contact-message" className="field-label">Your message (optional)</label>
                                <textarea id="contact-message" name="message" rows={4} className="field resize-y" />
                            </div>
                            <button type="submit" className="btn btn-primary w-full sm:w-auto">
                                Send message
                                <ArrowRight className="btn-arrow" aria-hidden="true" />
                            </button>
                        </form>
                    </div>

                    {details.length > 0 && (
                        <div>
                            <h2 className="display title-md">Contact details</h2>
                            <dl className="mt-4 divide-y divide-border border-y border-border">
                                {details.map((item) => (
                                    <div key={item.title} className="grid gap-1 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4 sm:py-4">
                                        <dt className="font-semibold">{item.title}</dt>
                                        <dd className="text-muted-foreground">{item.body}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}
                </div>
            </section>

            {mapSrc && (
                <section aria-label="Office map" className="border-t border-border">
                    <div className="relative h-56 bg-tint md:h-72">
                        <iframe
                            src={mapSrc}
                            className="absolute inset-0 h-full w-full"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            title="Office map"
                        />
                    </div>
                </section>
            )}
        </>
    );
}
