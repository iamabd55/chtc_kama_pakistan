import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, Briefcase } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import { getCareers } from "@/lib/public-data";
import type { CareerPost } from "@/lib/supabase/types";
import { formatDeadline, isClosed } from "@/components/company/deadline";

export const metadata: Metadata = buildPageMetadata({
    title: "Careers",
    description: "See open jobs at Al Nasir Motors Pakistan and apply online.",
    path: "/careers",
});

export const revalidate = 300;

export default async function CareersPage() {
    const [content, data] = await Promise.all([
        getSiteContent("careers"),
        getCareers(),
    ]);

    const now = new Date();
    const rows = ((data ?? []) as CareerPost[]).map((job) => ({ job, closed: isClosed(job.deadline, now) }));
    // Open roles first, each group keeps the nearest-deadline order.
    const jobs = [...rows.filter((row) => !row.closed), ...rows.filter((row) => row.closed)];

    return (
        <>
            <PageHero title={content.title} text={content.text} />

            <section className="section-sm">
                <div className="container">
                    {jobs.length === 0 ? (
                        <div className="flex max-w-2xl gap-4">
                            <Briefcase className="mt-1 h-7 w-7 shrink-0 text-primary" aria-hidden="true" />
                            <div>
                                <h2 className="display title-md">{content.emptyTitle}</h2>
                                <p className="mt-2 leading-relaxed text-muted-foreground">{content.emptyText}</p>
                            </div>
                        </div>
                    ) : (
                        <ul className="divide-y divide-border border-y border-border">
                            {jobs.map(({ job, closed }) => (
                                <li key={job.id}>
                                    <Link
                                        href={`/careers/${job.id}`}
                                        prefetch={false}
                                        className="group grid gap-3 py-5 md:grid-cols-[1.4fr_1fr_auto] md:items-center md:gap-6"
                                    >
                                        <div>
                                            <h2 className="display title-md group-hover:text-primary">{job.title}</h2>
                                            <p className="mt-1.5 text-muted-foreground">{job.department}</p>
                                        </div>
                                        <dl className="space-y-1 text-[0.9375rem]">
                                            <div className="flex gap-2"><dt className="font-semibold">Location</dt><dd>{job.location}</dd></div>
                                            <div className="flex gap-2"><dt className="font-semibold">Type</dt><dd className="capitalize">{job.job_type}</dd></div>
                                            <div className="flex gap-2"><dt className="font-semibold">Deadline</dt><dd>{formatDeadline(job.deadline)}</dd></div>
                                        </dl>
                                        <span className={`inline-flex items-center gap-2 font-semibold ${closed ? "text-muted-foreground" : "text-primary"}`}>
                                            {closed ? "Applications closed" : "View and apply"}
                                            {!closed && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>

            <section className="section-sm bg-tint">
                <div className="container grid gap-4 lg:grid-cols-[1fr_1.2fr] lg:gap-10">
                    <h2 className="display title-lg">{content.whyTitle}</h2>
                    <p className="max-w-2xl text-base leading-relaxed">{content.whyText}</p>
                </div>
            </section>
        </>
    );
}
