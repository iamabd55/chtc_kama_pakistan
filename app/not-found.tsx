import Link from "next/link";
import { ArrowRight } from "@/components/site/icons";

const LINKS = [
    { href: "/products", label: "Browse products" },
    { href: "/find-dealer", label: "Find a dealer" },
    { href: "/contact", label: "Contact us" },
];

export default function NotFound() {
    return (
        <section className="section">
            <div className="container">
                <p className="display title-lg text-primary" aria-hidden="true">404</p>
                <h1 className="display title-lg mt-4">We could not find that page</h1>
                <p className="lede mt-4 max-w-xl">The link may be old or the address mistyped. These pages are a good place to continue.</p>
                <ul className="mt-6 max-w-xl divide-y divide-border border-y border-border">
                    {LINKS.map((item) => (
                        <li key={item.href}>
                            <Link href={item.href} prefetch={false} className="group flex min-h-12 items-center justify-between gap-4 py-3 title-sm hover:text-primary">
                                {item.label}
                                <ArrowRight className="h-5 w-5 text-primary transition-transform group-hover:translate-x-1" aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>
                <Link href="/" prefetch={false} className="btn btn-primary mt-6">
                    Return to home
                    <ArrowRight className="btn-arrow" aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}
