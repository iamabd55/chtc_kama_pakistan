import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { getCareer } from "@/lib/public-data";
import { notFound } from "next/navigation";
import { Upload } from "@/components/site/icons";
import PageHero from "@/components/site/PageHero";
import FormStatus from "@/components/site/FormStatus";
import type { CareerPost } from "@/lib/supabase/types";
import { formatDeadline, isClosed } from "@/components/company/deadline";

export const dynamic = "force-dynamic";

interface CareerDetailPageProps {
    params: Promise<{ id: string }>;
    searchParams?: Promise<{ submitted?: string; error?: string; duplicate?: string }>;
}

// loading.tsx starts streaming first, so a missing job still answers 200; Next.js marks that page noindex.
export async function generateMetadata({ params }: CareerDetailPageProps): Promise<Metadata> {
    const { id } = await params;
    const job = (await getCareer(id)) as CareerPost | null;
    if (!job) notFound();

    return buildPageMetadata({
        title: `${job.title} Job in ${job.location}`,
        description: `Apply for the ${job.title} job (${job.department}, ${job.job_type}) at Al Nasir Motors Pakistan in ${job.location}. Deadline: ${formatDeadline(job.deadline)}.`,
        path: `/careers/${id}`,
    });
}

export default async function CareerDetailPage({ params, searchParams }: CareerDetailPageProps) {
    const { id } = await params;
    const resolved = searchParams ? await searchParams : undefined;
    const isSubmitted = resolved?.submitted === "1";
    const hasError = resolved?.error === "1";
    const isDuplicate = resolved?.duplicate === "1";

    const data = await getCareer(id);
    if (!data) notFound();

    const job = data as CareerPost;
    const closed = isClosed(job.deadline);

    return (
        <>
            <PageHero
                title={job.title}
                compact
                back={{ href: "/careers", label: "All careers" }}
                meta={
                    <>
                        <span>{job.department}</span>
                        <span>{job.location}</span>
                        <span className="capitalize">{job.job_type}</span>
                        <span>Deadline: {formatDeadline(job.deadline)}</span>
                        {job.salary_range && <span>{job.salary_range}</span>}
                    </>
                }
            />

            <section className="section-sm">
                <div className="container grid items-start gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
                    <div className="min-w-0 max-w-2xl space-y-7 wrap-anywhere">
                        <div>
                            <h2 className="display title-md">Role overview</h2>
                            <p className="mt-4 whitespace-pre-wrap leading-relaxed">{job.description}</p>
                        </div>
                        {job.requirements.length > 0 && (
                            <div>
                                <h2 className="display title-md">Requirements</h2>
                                <ul className="mt-4 list-disc space-y-2.5 pl-5 leading-relaxed marker:text-primary">
                                    {job.requirements.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {job.responsibilities.length > 0 && (
                            <div>
                                <h2 className="display title-md">Responsibilities</h2>
                                <ul className="mt-4 list-disc space-y-2.5 pl-5 leading-relaxed marker:text-primary">
                                    {job.responsibilities.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    <aside className="panel min-w-0 p-4 sm:p-6 lg:sticky lg:top-28">
                        {isSubmitted && <div className="mb-5"><FormStatus kind="success" title="Your application has been submitted. We will be in touch." /></div>}
                        {hasError && <div className="mb-5"><FormStatus kind="error" title="Submission failed. Please check all required fields and try again." /></div>}
                        {isDuplicate && <div className="mb-5"><FormStatus kind="error" title="You have already applied for this position with this email address." /></div>}

                        {closed ? (
                            <div>
                                <h2 className="display title-md">Applications closed</h2>
                                <p className="mt-3 leading-relaxed text-muted-foreground">
                                    The deadline for this role was {formatDeadline(job.deadline)}. Other openings are listed on the careers page.
                                </p>
                            </div>
                        ) : (
                            <>
                                <h2 className="display title-md">Apply for this role</h2>
                                <p className="mt-2 text-sm text-muted-foreground">Fields marked * are required.</p>

                                <form method="post" action="/api/careers/apply" encType="multipart/form-data" className="mt-5 space-y-4">
                                    <input type="hidden" name="career_post_id" value={job.id} />

                                    <div>
                                        <label htmlFor="apply-name" className="field-label">Full name *</label>
                                        <input id="apply-name" name="applicant_name" type="text" required autoComplete="name" placeholder="Muhammad Ali Khan" className="field" />
                                    </div>
                                    <div>
                                        <label htmlFor="apply-email" className="field-label">Email address *</label>
                                        <input id="apply-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="field" />
                                    </div>
                                    <div>
                                        <label htmlFor="apply-phone" className="field-label">Phone number *</label>
                                        <input id="apply-phone" name="phone" type="tel" required autoComplete="tel" placeholder="+92 300 0000000" className="field" />
                                    </div>
                                    <div>
                                        <label htmlFor="apply-cv-file" className="field-label">
                                            <Upload className="mr-1.5 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
                                            Upload CV (PDF, DOC, DOCX)
                                        </label>
                                        <input
                                            id="apply-cv-file"
                                            name="cv_file"
                                            type="file"
                                            accept=".pdf,.doc,.docx"
                                            className="field file:mr-3 file:rounded-[4px] file:border-0 file:bg-tint file:px-3 file:py-1 file:text-sm file:font-semibold file:text-primary"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="apply-cv-url" className="field-label">CV or portfolio link (optional)</label>
                                        <input id="apply-cv-url" name="cv_url" type="url" aria-describedby="apply-cv-hint" placeholder="https://linkedin.com/in/yourprofile" className="field" />
                                        <p id="apply-cv-hint" className="mt-1.5 text-sm text-muted-foreground">Upload a file or paste a link. At least one is required.</p>
                                    </div>
                                    <div>
                                        <label htmlFor="apply-cover" className="field-label">Cover letter (optional)</label>
                                        <textarea id="apply-cover" name="cover_letter" rows={4} placeholder="Tell us why you are a great fit for this role." className="field resize-y" />
                                    </div>

                                    <button type="submit" className="btn btn-primary w-full">Submit application</button>
                                </form>
                            </>
                        )}
                    </aside>
                </div>
            </section>
        </>
    );
}
