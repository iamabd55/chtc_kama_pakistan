import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FileText } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import ContentIcon from "@/components/site/ContentIcon";
import { TeamGrid } from "@/components/company/Portrait";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getStorageUrl } from "@/lib/supabase/storage";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import { fetchClients, fetchTeam, type Person } from "@/lib/leadership";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 300;

interface AboutSectionPageProps {
    params: Promise<{ section: string }>;
}

type Canonical = "team" | "clients" | "certifications";

/** "leadership" shows only the leadership team; "quality" is the certifications page. */
function resolveSection(raw: string): { canonical: Canonical; leadershipOnly: boolean } | null {
    if (raw === "leadership") return { canonical: "team", leadershipOnly: true };
    if (raw === "quality") return { canonical: "certifications", leadershipOnly: false };
    if (raw === "team" || raw === "clients" || raw === "certifications") return { canonical: raw, leadershipOnly: false };
    return null;
}

export async function generateStaticParams() {
    return ["team", "leadership", "clients", "certifications", "quality"].map((section) => ({ section }));
}

export async function generateMetadata({ params }: AboutSectionPageProps): Promise<Metadata> {
    const { section } = await params;
    const resolved = resolveSection(section);
    if (!resolved) return { title: "Page not found" };
    const headers = await getSiteContent("pageHeaders");
    const header = headers[resolved.canonical];
    return buildPageMetadata({ title: header.title, description: header.text, path: `/about/${resolved.canonical}` });
}

export default async function AboutSectionPage({ params }: AboutSectionPageProps) {
    const { section } = await params;
    const resolved = resolveSection(section);
    if (!resolved) notFound();

    const headers = await getSiteContent("pageHeaders");
    const header = headers[resolved.canonical];

    return (
        <>
            <PageHero title={header.title} text={header.text} back={{ href: "/about", label: "About us" }} />
            <section className="section-sm">
                <div className="container">
                    {resolved.canonical === "team" && <TeamSection leadershipOnly={resolved.leadershipOnly} />}
                    {resolved.canonical === "clients" && <ClientsSection />}
                    {resolved.canonical === "certifications" && <CertificationsSection />}
                </div>
            </section>
        </>
    );
}

async function TeamSection({ leadershipOnly }: { leadershipOnly: boolean }) {
    const people = await fetchTeam(leadershipOnly ? "leadership" : undefined);
    if (people.length === 0) return <p className="lede">No team members are listed yet.</p>;

    // fetchTeam already orders teams, so grouping keeps first-seen order.
    const leadPhotoId = people.find((person) => person.photo)?.id;
    const groups = new Map<string, Person[]>();
    for (const person of people) groups.set(person.team, [...(groups.get(person.team) ?? []), person]);

    return (
        <div className="space-y-10">
            {[...groups.entries()].map(([team, members]) => (
                <TeamGrid key={team || "team"} title={team} people={members} leadPhotoId={leadPhotoId} />
            ))}
        </div>
    );
}

async function ClientsSection() {
    const clients = await fetchClients();
    return (
        <ul className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-4">
            {clients.map((client, index) => (
                <li key={client.id} className="flex flex-col items-center justify-center gap-2 bg-white p-4">
                    <div className="relative flex h-16 w-full items-center justify-center">
                        <Image
                            src={client.logo}
                            alt=""
                            width={160}
                            height={80}
                            sizes="160px"
                            className="max-h-16 w-auto max-w-full object-contain"
                            loading={index === 0 ? "eager" : "lazy"}
                            fetchPriority={index === 0 ? "high" : undefined}
                        />
                    </div>
                    <p className="text-center text-[0.9375rem] font-semibold">
                        {client.website_url ? (
                            <a href={client.website_url} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center">
                                {client.name}
                            </a>
                        ) : (
                            client.name
                        )}
                    </p>
                </li>
            ))}
        </ul>
    );
}

async function CertificationsSection() {
    const [quality, { data }] = await Promise.all([
        getSiteContent("quality"),
        createPublicServerClient().from("certifications").select("id, title, thumbnail_url, document_url, description").eq("is_active", true).order("display_order"),
    ]);
    const certificates =
        data && data.length > 0
            ? data
            : quality.standards.map((item, index) => ({
                  id: `standard-${index}`,
                  title: item.title,
                  description: item.text,
                  thumbnail_url: null,
                  document_url: null,
              }));

    const firstThumbnail = certificates.find((cert) => cert.thumbnail_url);

    return (
        <div className="space-y-8">
            <div className="grid gap-4 lg:grid-cols-[2fr_3fr] lg:gap-10">
                <h2 className="display title-lg">{quality.commitmentTitle}</h2>
                <p className="max-w-2xl text-base leading-relaxed">{quality.commitmentText}</p>
            </div>

            <ul className="divide-y divide-border border-y border-border">
                {certificates.map((cert) => (
                    <li key={cert.id} className="grid grid-cols-[auto_1fr] items-start gap-3 py-4 sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-4">
                        {cert.thumbnail_url ? (
                            <div className="relative size-16 rounded-[4px] border border-border sm:size-20">
                                <Image
                                    src={getStorageUrl(cert.thumbnail_url)}
                                    alt=""
                                    fill
                                    sizes="(max-width: 639px) 64px, 80px"
                                    className="object-contain p-1"
                                    loading={cert === firstThumbnail ? "eager" : "lazy"}
                                    fetchPriority={cert === firstThumbnail ? "high" : undefined}
                                />
                            </div>
                        ) : (
                            <ContentIcon name="award" className="size-10 self-start text-primary" />
                        )}
                        <div>
                            <h3 className="title-sm">{cert.title}</h3>
                            {cert.description && <p className="mt-1 max-w-3xl text-[0.9375rem] leading-relaxed text-muted-foreground">{cert.description}</p>}
                        </div>
                        {cert.document_url && (
                            <a
                                href={getStorageUrl(cert.document_url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline col-start-2 justify-self-start sm:col-start-3"
                            >
                                <FileText aria-hidden="true" />
                                View document
                            </a>
                        )}
                    </li>
                ))}
            </ul>

            <div>
                <h2 className="display title-lg">{quality.processTitle}</h2>
                <ol className="mt-5 grid gap-5 md:grid-cols-3">
                    {quality.process.map((step, index) => (
                        <li key={step.title} className="border-t-2 border-primary pt-3">
                            <div className="flex items-center gap-3">
                                <ContentIcon name={step.icon} className="size-10 text-primary" />
                                <span className="text-sm font-semibold text-muted-foreground">{index + 1}</span>
                            </div>
                            <h3 className="title-sm mt-3">{step.title}</h3>
                            <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </div>
    );
}
