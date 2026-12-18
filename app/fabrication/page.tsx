import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import ClientLogos from "@/components/site/ClientLogos";
import Image from "next/image";
import { ArrowUpRight, Globe, Mail, MapPin, Phone } from "@/components/site/icons";
import HeroSlideshow from "@/components/fabrication/HeroSlideshow";
import PageHero from "@/components/site/PageHero";
import { TeamGrid } from "@/components/company/Portrait";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import { getStorageUrl } from "@/lib/supabase/storage";
import { fetchClients, fetchTeam } from "@/lib/leadership";

export const metadata: Metadata = buildPageMetadata({
    title: "Al-Bashir Custom Vehicle Fabrication",
    description: "Al-Bashir Custom Fabrication builds ambulances, mortuary vehicles, fire and rescue vehicles, mobile health units and luxury vehicles in Pakistan, since 1987.",
    path: "/fabrication",
});

export const revalidate = 300;

const asset = (path: string) => (path.startsWith("/") ? path : getStorageUrl(path));

export default async function FabricationPage() {
    const [fab, clients, team] = await Promise.all([getSiteContent("fabrication"), fetchClients(), fetchTeam("leadership")]);
    const slides = fab.slides.filter((slide) => slide.image).map((slide) => ({ ...slide, image: asset(slide.image) }));
    const website = fab.websiteUrl.trim();
    const websiteLabel = website.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const phoneHref = fab.phone.replace(/[^\d+]/g, "");

    return (
        <>
            <PageHero
                title={fab.title}
                text={fab.text}
                aside={slides.length > 0 ? <HeroSlideshow slides={slides} /> : undefined}
                meta={
                    fab.logo ? (
                        <span className="relative block h-14 w-40 rounded-[4px] border border-border bg-white">
                            <Image
                                src={asset(fab.logo)}
                                alt=""
                                fill
                                sizes="160px"
                                className="object-contain p-1.5"
                                loading={slides.length ? "lazy" : "eager"}
                                fetchPriority={slides.length ? undefined : "high"}
                            />
                        </span>
                    ) : undefined
                }
            />

            {fab.stats.length > 0 && (
                <section className="bg-primary text-white">
                    <dl className="container grid grid-cols-2 gap-x-3 gap-y-5 py-6 md:grid-cols-4 md:py-8">
                        {fab.stats.map((stat) => (
                            <div key={stat.label} className="flex flex-col md:border-l md:border-white/30 md:pl-6 md:first:border-l-0 md:first:pl-0">
                                <dt className="order-2 mt-1 text-[0.9375rem] font-semibold">{stat.label}</dt>
                                <dd className="display title-lg order-1">{stat.value}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            )}

            <section className="section-sm">
                <div className="container">
                    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                        <h2 data-words className="display title-lg">{fab.servicesTitle}</h2>
                        <p className="lede max-w-2xl">{fab.servicesText}</p>
                    </div>
                    <ul data-rise className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 lg:grid-cols-4">
                        {fab.services.map((service) => (
                            <li key={service.title}>
                                {service.image && (
                                    <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] border border-border bg-white">
                                        <Image src={asset(service.image)} alt="" fill sizes="(max-width: 1024px) 50vw, 290px" className="object-cover" loading="lazy" />
                                    </div>
                                )}
                                <h3 className="title-sm mt-3">{service.title}</h3>
                                <p className="mt-1 text-[0.9375rem] leading-normal text-muted-foreground">{service.text}</p>
                            </li>
                        ))}
                    </ul>
                    {fab.alsoBuilt.length > 0 && (
                        <ul className="mt-5 flex flex-wrap gap-2 border-t border-border pt-5">
                            {fab.alsoBuilt.map((item) => (
                                <li key={item} className="tag">
                                    {item}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>

            <ClientLogos title={fab.clientsTitle} clients={clients} className="border-y border-border bg-tint" />

            {team.length > 0 && (
                <section id="team" className="section-sm scroll-mt-24">
                    <div className="container">
                        <TeamGrid title={fab.teamTitle} people={team} showBio={false} />
                    </div>
                </section>
            )}

            <section className="section-sm bg-kama-blue-dark text-white">
                <div className="container grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
                    <div>
                        <h2 data-words className="display title-lg">{fab.ctaTitle}</h2>
                        <p className="mt-3 max-w-xl text-base leading-relaxed">{fab.ctaText}</p>
                        {website && (
                            <a href={website} target="_blank" rel="noopener noreferrer" className="btn btn-white mt-5 max-w-full wrap-anywhere">
                                <Globe aria-hidden="true" />
                                {websiteLabel}
                                <ArrowUpRight aria-hidden="true" />
                            </a>
                        )}
                    </div>
                    <ul className="self-center">
                        {fab.phone && (
                            <li>
                                <a href={`tel:${phoneHref}`} className="flex min-h-11 items-center gap-3 py-1.5 hover:underline">
                                    <Phone className="h-5 w-5 shrink-0 text-kama-gold-light" aria-hidden="true" />
                                    {fab.phone}
                                </a>
                            </li>
                        )}
                        {fab.email && (
                            <li>
                                <a href={`mailto:${fab.email}`} className="flex min-h-11 items-center gap-3 py-1.5 break-all hover:underline">
                                    <Mail className="h-5 w-5 shrink-0 text-kama-gold-light" aria-hidden="true" />
                                    {fab.email}
                                </a>
                            </li>
                        )}
                        {fab.address && (
                            <li className="flex min-h-11 items-center gap-3 py-1.5">
                                <MapPin className="h-5 w-5 shrink-0 text-kama-gold-light" aria-hidden="true" />
                                {fab.address}
                            </li>
                        )}
                    </ul>
                </div>
            </section>
        </>
    );
}
