"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormStatus, { FieldError } from "@/components/site/FormStatus";

type FormValues = {
    full_name: string;
    phone: string;
    email: string;
    city: string;
    message: string;
};

type FieldErrors = Partial<Record<keyof FormValues, string>>;

type ProductInquiryFormProps = {
    productId: string;
    productSlug: string;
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

    if (!values.full_name.trim()) {
        errors.full_name = "Full name is required.";
    }

    if (!values.phone.trim()) {
        errors.phone = "Phone number is required.";
    } else if (!/^\d{11}$/.test(values.phone)) {
        errors.phone = "Use 11 digits only (example: 03001234567).";
    }

    if (values.email.trim() && !EMAIL_REGEX.test(values.email.trim())) {
        errors.email = "Enter a valid email address.";
    }

    if (!values.city.trim()) {
        errors.city = "City is required.";
    }

    return errors;
}

export default function ProductInquiryForm({
    productId,
    productSlug,
    returnUrl,
}: ProductInquiryFormProps) {
    const router = useRouter();
    const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (redirectTimer.current) clearTimeout(redirectTimer.current);
    }, []);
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
        const nextValues = {
            ...values,
            [field]: value,
        };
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

        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.set("full_name", values.full_name.trim());
            formData.set("phone", values.phone.trim());
            formData.set("email", values.email.trim());
            formData.set("city", values.city.trim());
            formData.set("message", values.message.trim());
            formData.set("product_id", productId);
            formData.set("product_slug", productSlug);
            formData.set("return_url", returnUrl);

            const response = await fetch("/api/inquiries/product", {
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
                        : "Could not submit inquiry. Please check your details and try again.";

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
                    : "Inquiry submitted successfully. We have emailed your confirmation and status."
            );
            
            // Auto-redirect to tracker after 3 seconds
            if (ref) {
                redirectTimer.current = setTimeout(() => {
                    router.push(`/track-inquiry?ref=${encodeURIComponent(ref)}`);
                }, 3000);
            }
        } catch {
            setServerError("Network issue while submitting inquiry. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const describedBy = (field: keyof FormValues, extra?: string) =>
        [visibleErrors[field] ? `${field}-error` : null, extra].filter(Boolean).join(" ") || undefined;

    return (
        <form method="post" action="/api/inquiries/product" className="space-y-4" noValidate onSubmit={handleSubmit}>
            <input type="hidden" name="product_id" value={productId} />
            <input type="hidden" name="product_slug" value={productSlug} />
            <input type="hidden" name="return_url" value={returnUrl} />

            {success && (
                <FormStatus kind="success" title={success}>
                    {reference && (
                        <Link href={`/track-inquiry?ref=${encodeURIComponent(reference)}`} className="link inline-flex min-h-11 items-center">
                            Go to tracker
                        </Link>
                    )}
                </FormStatus>
            )}

            {serverError && <FormStatus kind="error" title={serverError} />}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                    <label htmlFor="pi-full_name" className="field-label">Full name *</label>
                    <input
                        id="pi-full_name"
                        name="full_name"
                        type="text"
                        autoComplete="name"
                        value={values.full_name}
                        onChange={(e) => setFieldValue("full_name", e.target.value)}
                        onBlur={() => setTouched((prev) => ({ ...prev, full_name: true }))}
                        required
                        aria-invalid={Boolean(visibleErrors.full_name)}
                        aria-describedby={describedBy("full_name")}
                        className="field"
                    />
                    {visibleErrors.full_name && <FieldError id="full_name-error">{visibleErrors.full_name}</FieldError>}
                </div>

                <div>
                    <label htmlFor="pi-phone" className="field-label">Phone *</label>
                    <input
                        id="pi-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={values.phone}
                        onChange={(e) => setFieldValue("phone", e.target.value.replace(/\D/g, "").slice(0, 11))}
                        onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                        required
                        inputMode="numeric"
                        aria-invalid={Boolean(visibleErrors.phone)}
                        aria-describedby={describedBy("phone", "phone-hint")}
                        className="field"
                    />
                    {visibleErrors.phone && <FieldError id="phone-error">{visibleErrors.phone}</FieldError>}
                    <p id="phone-hint" className="mt-1.5 text-sm text-muted-foreground">Use 11 digits, for example 03001234567.</p>
                </div>

                <div>
                    <label htmlFor="pi-email" className="field-label">Email</label>
                    <input
                        id="pi-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={values.email}
                        onChange={(e) => setFieldValue("email", e.target.value)}
                        onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                        aria-invalid={Boolean(visibleErrors.email)}
                        aria-describedby={describedBy("email")}
                        className="field"
                    />
                    {visibleErrors.email && <FieldError id="email-error">{visibleErrors.email}</FieldError>}
                </div>

                <div>
                    <label htmlFor="pi-city" className="field-label">City *</label>
                    <input
                        id="pi-city"
                        name="city"
                        type="text"
                        autoComplete="address-level2"
                        value={values.city}
                        onChange={(e) => setFieldValue("city", e.target.value)}
                        onBlur={() => setTouched((prev) => ({ ...prev, city: true }))}
                        required
                        aria-invalid={Boolean(visibleErrors.city)}
                        aria-describedby={describedBy("city")}
                        className="field"
                    />
                    {visibleErrors.city && <FieldError id="city-error">{visibleErrors.city}</FieldError>}
                </div>
            </div>

            <div>
                <label htmlFor="pi-message" className="field-label">Your requirement</label>
                <textarea
                    id="pi-message"
                    name="message"
                    rows={3}
                    value={values.message}
                    onChange={(e) => setFieldValue("message", e.target.value)}
                    className="field"
                />
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button type="submit" disabled={submitting} className="btn btn-primary w-full sm:w-auto">
                    {submitting ? "Submitting..." : "Submit inquiry"}
                </button>
                <Link href={`/get-quote?product=${productSlug}`} className="btn btn-outline w-full sm:w-auto" prefetch={false}>
                    Prefer pricing? Get a quote
                </Link>
            </div>
        </form>
    );
}
