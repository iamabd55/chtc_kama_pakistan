import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import ContentIcon from "@/components/site/ContentIcon";
import { TeamGrid } from "@/components/company/Portrait";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { fetchTeam } from "@/lib/leadership";

export const metadata: Metadata = buildPageMetadata({
    title: "About Us",
    description: "Learn about Al Nasir Motors Pakistan, its history, leadership and partnerships in commercial vehicles across Pakistan.",
    path: "/about",
});

export const revalidate = 300;

export default async function AboutPage() {
    const [about, global, headers] = await Promise.all([getSiteContent("about"), getSiteContent("global"), getSiteContent("pageHeaders")]);
    const [leaders, categories] = await Promise.all([
        fetchTeam("leadership"),
        createPublicServerClient()
            .from("categories")
            .select("id, name, slug")
            .eq("is_active", true)
            .order("display_order")
            .then((res) => res.data ?? []),
    ]);

    return (
        <>
            <PageHero title={about.title} text={about.text} />

            <section className="section-sm">
                <div className="container grid gap-4 lg:grid-cols-[2fr_3fr] lg:gap-10">
                    <h2 className="display title-lg">{about.legacyTitle}</h2>
                    <div className="max-w-[46rem] space-y-4 text-base leading-relaxed">
                        {about.legacyParagraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </div>
                </div>
            </section>

            {leaders.length > 0 && (
                <section className="section-sm bg-tint">
                    <div className="container">
                        <TeamGrid title={about.leadershipTitle} people={leaders} />
                    </div>
                </section>
            )}

            <section className="section-sm">
                <div className="container grid gap-4 lg:grid-cols-[2fr_3fr] lg:gap-10">
                    <h2 data-words className="display title-lg">{about.partnerTitle}</h2>
                    <div className="max-w-[46rem] space-y-4 text-base leading-relaxed">
                        {about.partnerParagraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </div>
                </div>
                {about.highlights.length > 0 && (
                    <ul className="container grid gap-x-10 lg:grid-cols-2 mt-6">
                        {about.highlights.map((item) => (
                            <li key={item.title} className="grid grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 border-t border-border py-4">
                                <ContentIcon name={item.icon} className="size-10 text-primary" />
                                <h3 className="title-sm">{item.title}</h3>
                                <p className="col-start-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.text}</p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {about.timeline.length > 0 && (
                <section className="section-sm bg-tint">
                    <div className="container">
                        <h2 className="display title-lg">{about.timelineTitle}</h2>
                        <ol data-rise className="mt-8 flex flex-col md:flex-row">
                            {about.timeline.map((item) => (
                                <li
                                    key={item.year + item.title}
                                    className="relative border-l-2 border-primary pb-6 pl-5 last:pb-0 md:flex-1 md:border-l-0 md:border-t-2 md:pb-0 md:pl-0 md:pr-5 md:pt-5 md:last:pr-0"
                                >
                                    <span aria-hidden="true" className="absolute -left-[7px] top-1 h-3 w-3 bg-kama-gold md:-top-[7px] md:left-0" />
                                    <p className="display title-md text-primary">{item.year}</p>
                                    <h3 className="title-sm mt-2">{item.title}</h3>
                                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.text}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>
            )}

            {categories.length > 0 && (
                <section className="section-sm">
                    <div className="container grid gap-4 lg:grid-cols-[2fr_3fr] lg:gap-10">
                        <div>
                            <h2 className="display title-lg">{headers.products.title}</h2>
                            <p className="lede mt-4">{headers.products.text}</p>
                        </div>
                        <ul className="grid self-start gap-x-6 border-b border-border sm:grid-cols-2">
                            {categories.map((category) => (
                                <li key={category.id} className="border-t border-border">
                                    <Link
                                        href={`/products/${category.slug}`}
                                        prefetch={false}
                                        className="group flex min-h-12 items-center justify-between gap-4 py-2 text-base font-semibold hover:text-primary"
                                    >
                                        {category.name}
                                        <ArrowRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            )}

            <section className="section-sm border-t border-border">
                <div className="container grid gap-6 lg:grid-cols-[2fr_3fr] lg:gap-10">
                    <div>
                        <h2 className="display title-lg">{about.qualityTitle}</h2>
                        <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">{about.qualityText}</p>
                    </div>
                    <div>
                        <h2 className="display title-lg">{about.reasonsTitle}</h2>
                        <ul className="mt-4 divide-y divide-border border-y border-border">
                            {about.reasons.map((reason) => (
                                <li key={reason} className="py-2.5 leading-relaxed">
                                    {reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="section-sm bg-kama-blue-dark text-white">
                <div className="container">
                    <h2 className="display title-lg">{about.missionTitle}</h2>
                    <p className="mt-3 max-w-2xl text-base leading-relaxed">{about.missionText}</p>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link href="/get-quote" prefetch={false} className="btn btn-white">
                            {global.quoteButtonLabel}
                            <ArrowRight className="btn-arrow" aria-hidden="true" />
                        </Link>
                        <Link href="/find-dealer" prefetch={false} className="btn btn-outline-white">
                            {global.dealerButtonLabel}
                        </Link>
                    </div>
                </div>
            </section>
        </>
    );
}
