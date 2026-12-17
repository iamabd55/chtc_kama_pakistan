"use client";

import { useEffect } from "react";
import Link from "next/link";
import FormStatus from "@/components/site/FormStatus";

export default function ProductsError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Products error:", error);
    }, [error]);

    return (
        <section className="section">
            <div className="container max-w-xl">
                <h1 className="display title-lg mb-6">Could not load products</h1>
                <FormStatus kind="error" title="Something went wrong">
                    <p>We ran into an issue loading the product catalog. Please try again or browse our other pages.</p>
                </FormStatus>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={reset} className="btn btn-primary">
                        Try again
                    </button>
                    <Link href="/" className="btn btn-outline">
                        Back to home
                    </Link>
                </div>
            </div>
        </section>
    );
}
