"use client";

import type { SiteContent } from "@/lib/siteContent";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Search } from "@/components/site/icons";
import FormStatus, { FieldError } from "@/components/site/FormStatus";
import { normalizeInquiryReference } from "@/lib/inquiries";

type TrackerResult = {
    reference: string;
    status: string;
    statusKey: "received" | "in-review" | "responded";
    statusDescription: string;
    stepIndex: number;
    submittedAt: string;
    updatedAt: string;
};

const steps = [
    {
        key: "received",
        title: "Received",
        textKey: "receivedText",
    },
    {
        key: "in-review",
        title: "In review",
        textKey: "inReviewText",
    },
    {
        key: "responded",
        title: "Responded",
        textKey: "respondedText",
    },
] as const;

type TrackInquiryFormProps = {
    initialRef?: string;
    copy: SiteContent["messages"]["tracking"];
};

export default function TrackInquiryForm({ initialRef = "", copy }: TrackInquiryFormProps) {
    const [reference, setReference] = useState(initialRef);
    const [submittedReference, setSubmittedReference] = useState(initialRef);
    const [result, setResult] = useState<TrackerResult | null>(null);
    const [loading, setLoading] = useState(Boolean(initialRef));
    const [error, setError] = useState<string | null>(null);

    const runLookup = async (value: string) => {
        const nextReference = normalizeInquiryReference(value);

        if (!nextReference) {
            setError("Enter a valid reference number like INQ-1234ABCD.");
            setResult(null);
            return;
        }

        setLoading(true);
        setError(null);
        setSubmittedReference(nextReference);

        try {
            const response = await fetch(`/api/inquiries/track?ref=${encodeURIComponent(nextReference)}`, {
                headers: { Accept: "application/json" },
            });

            const payload = await response.json().catch(() => ({}));

            if (!response.ok || !payload?.ok) {
                setResult(null);
                setError(
                    typeof payload?.error === "string"
                        ? payload.error
                        : "Could not find this inquiry right now."
                );
                return;
            }

            setResult(payload.inquiry as TrackerResult);
        } catch {
            setResult(null);
            setError("Network issue while checking your inquiry. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (initialRef) {
            void runLookup(initialRef);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialRef]);

    const activeStep = result?.stepIndex ?? -1;
    const formatDateTime = (value: string) =>
        new Date(value).toLocaleString("en-PK", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

    return (
        <div className="mx-auto max-w-3xl">
            <form
                className="panel p-4 md:p-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    void runLookup(reference);
                }}
                noValidate
            >
                <label htmlFor="inquiry-reference" className="field-label">Reference number</label>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <input
                            id="inquiry-reference"
                            value={reference}
                            onChange={(event) => setReference(event.target.value)}
                            placeholder="INQ-1234ABCD"
                            className="field pl-10"
                            autoComplete="off"
                            inputMode="text"
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? "inquiry-reference-error" : "inquiry-reference-hint"}
                        />
                    </div>
                    <button type="submit" disabled={loading} className="btn btn-primary">
                        {loading ? "Checking..." : "Check status"}
                    </button>
                </div>
                {error ? (
                    <FieldError id="inquiry-reference-error">{error}</FieldError>
                ) : (
                    <p id="inquiry-reference-hint" className="mt-2 text-sm text-muted-foreground">
                        Paste the reference exactly as shown in your confirmation, for example INQ-1234ABCD.
                    </p>
                )}
                <p className="mt-2 text-sm">
                    <Link href="/contact" prefetch={false} className="link inline-flex min-h-11 items-center gap-1.5">
                        Need help finding your reference?
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                </p>
            </form>

            {!result && submittedReference && !loading && !error && (
                <div className="mt-6">
                    <FormStatus kind="error" title={`We checked ${submittedReference}, but there is no live status yet.`} />
                </div>
            )}

            {result && (
                <div className="mt-6" aria-live="polite">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <h2 className="display title-md">{result.status}</h2>
                        <span className="tag">{result.reference}</span>
                    </div>
                    <p className="mt-2 text-muted-foreground">{result.statusDescription}</p>

                    <ol className="mt-6 grid gap-4 sm:grid-cols-3">
                        {steps.map((step, index) => {
                            const isComplete = activeStep > index;
                            const isActive = activeStep === index;
                            return (
                                <li
                                    key={step.key}
                                    aria-current={isActive ? "step" : undefined}
                                    className={`border-t-4 pt-4 ${isActive ? "border-primary" : isComplete ? "border-ink" : "border-border"}`}
                                >
                                    <span
                                        className={`flex h-8 w-8 items-center justify-center rounded-[4px] text-sm font-bold ${
                                            isActive ? "bg-primary text-white" : isComplete ? "bg-ink text-white" : "border border-border text-muted-foreground"
                                        }`}
                                    >
                                        {isComplete ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                                    </span>
                                    <h3 className="title-sm mt-3">
                                        {step.title}
                                        {isActive && <span className="sr-only"> (current step)</span>}
                                        {isComplete && <span className="sr-only"> (done)</span>}
                                    </h3>
                                    <p className="mt-1.5 text-sm text-muted-foreground">{copy[step.textKey]}</p>
                                </li>
                            );
                        })}
                    </ol>

                    <dl className="mt-6 grid gap-px border-y border-border sm:grid-cols-2 sm:divide-x sm:divide-border">
                        <div className="py-4 sm:pr-6">
                            <dt className="text-sm font-semibold">Submitted</dt>
                            <dd className="mt-1 text-muted-foreground">{formatDateTime(result.submittedAt)}</dd>
                        </div>
                        <div className="py-4 sm:pl-6">
                            <dt className="text-sm font-semibold">Last updated</dt>
                            <dd className="mt-1 text-muted-foreground">{formatDateTime(result.updatedAt)}</dd>
                        </div>
                    </dl>
                </div>
            )}
        </div>
    );
}
