"use client";

import type { SiteContent } from "@/lib/siteContent";
import { useState } from "react";
import { Send, Star } from "@/components/site/icons";
import FormStatus from "@/components/site/FormStatus";
import { cn } from "@/lib/utils";

interface TestimonialSubmitFormProps {
    initialError?: string | null;
    initialSuccess?: boolean;
    compact?: boolean;
    copy: SiteContent["messages"]["review"];
}

export default function TestimonialSubmitForm({
    initialError = null,
    initialSuccess = false,
    compact = false,
    copy,
}: TestimonialSubmitFormProps) {
    const [customerName, setCustomerName] = useState("");
    const [customerTitle, setCustomerTitle] = useState("");
    const [company, setCompany] = useState("");
    const [content, setContent] = useState("");
    const [rating, setRating] = useState<number | null>(5);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(initialError);
    const [success, setSuccess] = useState(initialSuccess);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setError(null);

        try {
            const response = await fetch("/api/testimonials/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    customer_name: customerName,
                    customer_title: customerTitle,
                    company,
                    content,
                    rating,
                }),
            });

            const payload = await response.json().catch(() => ({}));

            if (!response.ok || !payload.ok) {
                setError(payload.error || "Unable to submit your review. Please try again.");
                return;
            }

            setSuccess(true);
            setCustomerName("");
            setCustomerTitle("");
            setCompany("");
            setContent("");
            setRating(5);
        } catch {
            setError("Network error. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    if (success) {
        return (
            <FormStatus kind="success" title={copy.thanksTitle}>
                <p className="text-muted-foreground">
                    {copy.thanksText}
                </p>
            </FormStatus>
        );
    }

    return (
        <form onSubmit={handleSubmit} className={cn("panel space-y-4 p-4 md:p-6", compact && "p-5")}>
            {!compact && (
                <div>
                    <h2 className="display title-md">{copy.title}</h2>
                    <p className="mt-2 text-muted-foreground">
                        {copy.text}
                    </p>
                </div>
            )}

            {error && <FormStatus kind="error" title={error} />}

            <div className={cn("grid gap-4", compact ? "grid-cols-1" : "sm:grid-cols-2")}>
                <div>
                    <label htmlFor="review-name" className="field-label">Your name</label>
                    <input id="review-name" required autoComplete="name" className="field" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                </div>
                <div>
                    <label htmlFor="review-company" className="field-label">Company (optional)</label>
                    <input id="review-company" autoComplete="organization" className="field" value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
            </div>

            <div>
                <label htmlFor="review-title" className="field-label">Your role or title (optional)</label>
                <input id="review-title" autoComplete="organization-title" className="field" value={customerTitle} onChange={(e) => setCustomerTitle(e.target.value)} />
            </div>

            <fieldset>
                <legend className="field-label">Your rating</legend>
                <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                        <label key={value} className="relative grid size-11 cursor-pointer place-items-center">
                            <input
                                type="radio"
                                name="rating"
                                value={value}
                                checked={rating === value}
                                onChange={() => setRating(value)}
                                className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                            />
                            <Star
                                className={cn(
                                    "h-8 w-8 rounded-[4px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary",
                                    rating && value <= rating ? "fill-kama-gold text-kama-gold" : "text-input"
                                )}
                                aria-hidden="true"
                            />
                        </label>
                    ))}
                </div>
            </fieldset>

            <div>
                <label htmlFor="review-content" className="field-label">Describe your experience</label>
                <textarea
                    id="review-content"
                    required
                    minLength={20}
                    maxLength={2000}
                    rows={compact ? 4 : 5}
                    className="field min-h-[7rem] resize-y"
                    aria-describedby="review-content-hint"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                />
                <p id="review-content-hint" className="mt-1.5 text-sm text-muted-foreground">At least 20 characters.</p>
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary w-full sm:w-auto">
                <Send aria-hidden="true" />
                {submitting ? "Submitting..." : "Submit review"}
            </button>
        </form>
    );
}
