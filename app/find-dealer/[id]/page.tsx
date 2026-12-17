import { getDealer, getDealers } from "@/lib/public-data";
import { BRAND_LABELS } from "@/components/site/ProductCard";
import { notFound } from "next/navigation";
import { MapPin, WhatsApp, Navigation, Phone } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import type { Dealer } from "@/lib/supabase/types";
import { buildPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const dynamic = "force-static";
export const revalidate = 120;

interface PageProps {
    params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
    return (await getDealers()).map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    const data = await getDealer(id);

    if (!data) return { title: "Dealer Not Found" };

    return buildPageMetadata({
        title: `${data.name} - Find Dealer`,
        description: `${data.name} in ${data.city}, ${data.province}. Contact details and location map.`,
        path: `/find-dealer/${id}`,
        imageAlt: `${data.name} dealer location`,
    });
}

export default async function DealerDetailPage({ params }: PageProps) {
    const { id } = await params;
    const data = await getDealer(id);
    if (!data) notFound();

    const dealer = data as Dealer;

    const mapQuery = `${dealer.name}, ${dealer.address}`;
    const embedQuery =
        dealer.lat != null && dealer.lng != null
            ? `${dealer.lat},${dealer.lng} (${dealer.name})`
            : mapQuery;
    const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(embedQuery)}&z=15&output=embed`;
    const mapsUrl =
        dealer.google_maps_url ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

    const typeLabel = { sales: "Sales", service: "Service", both: "Sales and service" }[dealer.dealer_type] ?? dealer.dealer_type;
    const details: Array<[string, string]> = [
        ["Type", typeLabel],
        ["Brands", dealer.brands?.length ? dealer.brands.map((brand) => BRAND_LABELS[brand] ?? brand).join(", ") : "All brands"],
    ];
    if (dealer.working_hours) details.push(["Hours", dealer.working_hours]);

    return (
        <>
            <PageHero
                compact
                title={dealer.name}
                text={`${dealer.city}, ${dealer.province}`}
                back={{ href: "/find-dealer", label: "Back to find a dealer" }}
            />

            <section className="section-sm">
                <div className="container grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
                    <div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                            <a href={`tel:${dealer.phone.replace(/[^+\d]/g, "")}`} className="btn btn-primary">
                                <Phone aria-hidden="true" />
                                Call {dealer.phone}
                            </a>
                            {dealer.whatsapp && (
                                <a
                                    href={`https://wa.me/${dealer.whatsapp.replace(/[^\d]/g, "")}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-outline"
                                >
                                    <WhatsApp aria-hidden="true" />
                                    WhatsApp
                                </a>
                            )}
                            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                                <Navigation aria-hidden="true" />
                                Directions
                            </a>
                        </div>

                        <dl className="mt-6 divide-y divide-border border-y border-border">
                            <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                                <dt className="font-semibold">Address</dt>
                                <dd className="flex items-start gap-2 text-muted-foreground">
                                    <MapPin className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                    {dealer.address}
                                </dd>
                            </div>
                            {dealer.email && (
                                <div className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                                    <dt className="font-semibold">Email</dt>
                                    <dd>
                                        <a href={`mailto:${dealer.email}`} className="link break-all">{dealer.email}</a>
                                    </dd>
                                </div>
                            )}
                            {details.map(([label, value]) => (
                                <div key={label} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                                    <dt className="font-semibold">{label}</dt>
                                    <dd className="text-muted-foreground">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div className="overflow-hidden rounded-[8px] border border-border lg:sticky lg:top-24">
                        <div className="relative aspect-[4/3] max-h-96 w-full bg-tint">
                            <iframe
                                src={mapEmbedUrl}
                                className="absolute inset-0 h-full w-full"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                title={`${dealer.name} map`}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
