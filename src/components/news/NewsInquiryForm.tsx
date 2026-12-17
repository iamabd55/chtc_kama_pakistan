"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";
import FormStatus, { FieldError } from "@/components/site/FormStatus";

type FormValues = {
    full_name: string;
    phone: string;
    email: string;
    city: string;
    message: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

type NewsInquiryFormProps = {
    newsTitle: string;
    newsSlug: string;
    newsCategory: string;
    returnUrl: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emptyValues: FormValues = {
    full_name: "",
    phone: "",
    email: "",
    city: "",
    message: "",
};

function validate(values: FormValues): FieldErrors {
    const errors: FieldErrors = {};

    if (!values.full_name.trim()) errors.full_name = "Full name is required.";

    if (!values.phone.trim()) {
        errors.phone = "Phone number is required.";
    } else if (!/^\d{11}$/.test(values.phone.trim())) {
        errors.phone = "Use 11 digits only (03XXXXXXXXX).";
    }

    if (!values.city.trim()) errors.city = "City is required.";

    if (values.email.trim() && !EMAIL_REGEX.test(values.email.trim())) {
        errors.email = "Enter a valid email address.";
    }

    return errors;
}

export default function NewsInquiryForm({
    newsTitle,
    newsSlug,
    newsCategory,
    returnUrl,
}: NewsInquiryFormProps) {
    const [values, setValues] = useState<FormValues>(emptyValues);
    const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});
    const [errors, setErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [reference, setReference] = useState<string | null>(null);

    const visibleErrors = useMemo(() => {
        const next: FieldErrors = {};
        (Object.keys(errors) as (keyof FormValues)[]).forEach((key) => {
            if (touched[key] || submitting) {
                next[key] = errors[key];
            }
        });
        return next;
    }, [errors, touched, submitting]);

    const setFieldValue = (field: keyof FormValues, value: string) => {
        const nextValues = { ...values, [field]: value };
        setValues(nextValues);
        setErrors(validate(nextValues));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setServerError(null);
        setSuccess(null);

        const nextErrors = validate(values);
        setErrors(nextErrors);
        setTouched({
            full_name: true,
            phone: true,
            email: true,
            city: true,
            message: true,
        });

        if (Object.keys(nextErrors).length > 0) return;

        setSubmitting(true);

        try {
            const formData = new FormData();
            formData.set("full_name", values.full_name.trim());
            formData.set("phone", values.phone.trim());
            formData.set("email", values.email.trim());
            formData.set("city", values.city.trim());
            formData.set("message", values.message.trim());
            formData.set("news_title", newsTitle);
            formData.set("news_slug", newsSlug);
            formData.set("news_category", newsCategory);
            formData.set("return_url", returnUrl);

            const response = await fetch("/api/inquiries/news", {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "X-Requested-With": "fetch",
                },
                body: formData,
            });

            const payload = await response.json().catch(() => ({}));
            if (!response.ok || !payload?.ok) {
                const field = payload?.field as keyof FormValues | undefined;
                const message =
                    typeof payload?.error === "string"
                        ? payload.error
                        : "Could not submit inquiry. Please try again.";

                setServerError(message);
                if (field) {
                    setErrors((prev) => ({ ...prev, [field]: message }));
                    setTouched((prev) => ({ ...prev, [field]: true }));
                }
                return;
            }

            setValues(emptyValues);
            setTouched({});
            setErrors({});
            const ref = typeof payload?.reference === "string" ? payload.reference : null;
            setReference(ref);
            setSuccess(
                ref
                    ? `Inquiry submitted successfully! Reference: ${ref}. Redirecting to tracker in 3 seconds...`
                    : "Inquiry submitted successfully. Our team will contact you shortly."
            );
            
            // Auto-redirect to tracker after 3 seconds
            if (ref) {
                setTimeout(() => {
                    window.location.href = `/track-inquiry?ref=${encodeURIComponent(ref)}`;
                }, 3000);
            }
        } catch {
            setServerError("Network issue while submitting inquiry. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const fieldProps = (field: keyof FormValues) => ({
        id: `news-${field}`,
        name: field,
        "aria-invalid": Boolean(visibleErrors[field]) || undefined,
        "aria-describedby": visibleErrors[field] ? `news-${field}-error` : undefined,
        onBlur: () => setTouched((prev) => ({ ...prev, [field]: true })),
        className: "field",
    });

    return (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            {success && (
                <FormStatus kind="success" title={success}>
                    {reference && (
                        <Link href={`/track-inquiry?ref=${encodeURIComponent(reference)}`} className="link inline-flex min-h-11 items-center gap-1.5">
                            Go to tracker
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                    )}
                </FormStatus>
            )}

            {serverError && <FormStatus kind="error" title={serverError} />}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <label htmlFor="news-full_name" className="field-label">Full name</label>
                    <input {...fieldProps("full_name")} type="text" value={values.full_name} onChange={(e) => setFieldValue("full_name", e.target.value)} required autoComplete="name" />
                    {visibleErrors.full_name && <FieldError id="news-full_name-error">{visibleErrors.full_name}</FieldError>}
                </div>

                <div>
                    <label htmlFor="news-phone" className="field-label">Phone</label>
                    <input
                        {...fieldProps("phone")}
                        type="tel"
                        value={values.phone}
                        onChange={(e) => setFieldValue("phone", e.target.value.replace(/\D/g, "").slice(0, 11))}
                        required
                        inputMode="numeric"
                        autoComplete="tel"
                        placeholder="03XXXXXXXXX"
                    />
                    {visibleErrors.phone ? (
                        <FieldError id="news-phone-error">{visibleErrors.phone}</FieldError>
                    ) : (
                        <p className="mt-1.5 text-sm text-muted-foreground">Use 11 digits (03XXXXXXXXX)</p>
                    )}
                </div>

                <div>
                    <label htmlFor="news-email" className="field-label">Email (optional)</label>
                    <input {...fieldProps("email")} type="email" value={values.email} onChange={(e) => setFieldValue("email", e.target.value)} autoComplete="email" />
                    {visibleErrors.email && <FieldError id="news-email-error">{visibleErrors.email}</FieldError>}
                </div>

                <div>
                    <label htmlFor="news-city" className="field-label">City</label>
                    <input {...fieldProps("city")} type="text" value={values.city} onChange={(e) => setFieldValue("city", e.target.value)} required autoComplete="address-level2" />
                    {visibleErrors.city && <FieldError id="news-city-error">{visibleErrors.city}</FieldError>}
                </div>
            </div>

            <div>
                <label htmlFor="news-message" className="field-label">Your question or requirements (optional)</label>
                <textarea
                    id="news-message"
                    name="message"
                    rows={3}
                    value={values.message}
                    onChange={(e) => setFieldValue("message", e.target.value)}
                    className="field"
                />
            </div>

            <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? "Submitting..." : "Submit inquiry"}
            </button>
        </form>
    );
}
