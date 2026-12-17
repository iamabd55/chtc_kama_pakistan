import PageHero from "@/components/site/PageHero";

interface LegalSection {
    title: string;
    paragraphs: string[];
    bullets: string[];
}

interface LegalDocumentProps {
    title: string;
    text: string;
    updated: string;
    sections: LegalSection[];
    /** Heading of the table of contents. */
    contentsLabel?: string;
}

export default function LegalDocument({ title, text, updated, sections, contentsLabel = "On this page" }: LegalDocumentProps) {
    return (
        <>
            <PageHero title={title} text={text} meta={<span>{updated}</span>} />
            <section className="section-sm">
                <div className="container grid gap-8 lg:grid-cols-[17rem_minmax(0,44rem)] lg:gap-12">
                    <nav aria-label={contentsLabel} className="hidden lg:block">
                        <div className="sticky top-28">
                            <p className="title-sm">{contentsLabel}</p>
                            <ol className="mt-3 border-l border-border">
                                {sections.map((section, index) => (
                                    <li key={section.title}>
                                        <a
                                            href={`#section-${index + 1}`}
                                            className="-ml-px flex min-h-11 items-center border-l-2 border-transparent py-1.5 pl-4 text-[0.9375rem] hover:border-primary hover:text-primary"
                                        >
                                            {section.title}
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </nav>
                    <div className="min-w-0 space-y-7 wrap-anywhere">
                        {sections.map((section, index) => (
                            <section key={section.title} id={`section-${index + 1}`} className="scroll-mt-28">
                                <h2 className="display title-md">{section.title}</h2>
                                <div className="mt-3 space-y-3 text-base leading-relaxed">
                                    {section.paragraphs.map((paragraph) => (
                                        <p key={paragraph}>{paragraph}</p>
                                    ))}
                                    {section.bullets.length > 0 && (
                                        <ul className="list-disc space-y-2.5 pl-5 marker:text-primary">
                                            {section.bullets.map((bullet) => (
                                                <li key={bullet}>{bullet}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </section>
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
