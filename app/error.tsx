"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "@/components/site/icons";

const LINKS = [
    { href: "/products", label: "Products" },
    { href: "/find-dealer", label: "Find a dealer" },
    { href: "/contact", label: "Contact us" },
];

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("Unhandled error:", error);
    }, [error]);

    return (
        <section className="section">
            <div className="container">
                <h1 className="display title-lg">Something went wrong</h1>
                <p className="lede mt-4 max-w-xl">
                    An unexpected error occurred. Please try again, or reach our team if the problem continues.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button type="button" onClick={reset} className="btn btn-primary">
                        <RotateCcw aria-hidden="true" />
                        Try again
                    </button>
                    {LINKS.map((item) => (
                        <Link key={item.href} href={item.href} prefetch={false} className="link inline-flex min-h-11 items-center">
                            {item.label}
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
