"use client";

import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePagePath } from "@/hooks/usePagePath";
import { ArrowRight, ChevronDown, Menu, Phone, X } from "@/components/site/icons";
import type { PublicSiteSettings } from "@/lib/siteSettings";
import type { SiteContent } from "@/lib/siteContent";
import { getStorageUrl } from "@/lib/supabase/storage";
import { clsx } from "clsx";
import AnnouncementBanner from "@/components/AnnouncementBanner";

export interface NavCategory {
    name: string;
    slug: string;
    image: string | null;
    products: { name: string; slug: string }[];
}

interface NavItem {
    label: string;
    href: string;
    children?: { label: string; href: string }[];
    mega?: boolean;
}

const NAV_ITEMS: NavItem[] = [
    { label: "Products", href: "/products", mega: true },
    { label: "Brands", href: "/brands" },
    { label: "Fabrication", href: "/fabrication" },
    { label: "Dealers", href: "/find-dealer" },
    { label: "After sales", href: "/after-sales" },
    {
        label: "About",
        href: "/about",
        children: [
            { label: "About Al Nasir Motors", href: "/about" },
            { label: "Leadership and team", href: "/about/leadership" },
            { label: "Quality and certifications", href: "/about/certifications" },
            { label: "Valued clients", href: "/about/clients" },
            { label: "Testimonials", href: "/testimonials" },
            { label: "Gallery", href: "/gallery" },
            { label: "Careers", href: "/careers" },
        ],
    },
    { label: "News", href: "/news" },
    { label: "Contact", href: "/contact" },
];

/** The Products menu lists this many models per category, then links to the rest. */
const MENU_MODELS = 5;

interface HeaderProps {
    settings: PublicSiteSettings;
    content: SiteContent["global"];
    navCategories: NavCategory[];
}

const Header = ({ settings, content, navCategories }: HeaderProps) => {
    const pathname = usePagePath();
    const [openMenu, setOpenMenu] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [atTop, setAtTop] = useState(true);
    const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const phoneHref = `tel:${settings.officePhone.replace(/[^+\d]/g, "")}`;

    const closeAll = () => {
        setOpenMenu(null);
        setMobileOpen(false);
    };

    // On the home page the header lies over the photo until the visitor scrolls or opens a menu.
    const isHome = pathname === "/";
    const leadLogo = pathname === "/about" || pathname === "/find-dealer" || pathname.startsWith("/find-dealer/");
    const overlay = isHome && atTop && !openMenu && !mobileOpen;

    useEffect(() => {
        if (!isHome) return;
        const onScroll = () => setAtTop(window.scrollY < 40);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [isHome]);

    // A short delay lets the pointer travel from the link to the panel.
    const hoverOpen = (label: string | null) => {
        clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(() => setOpenMenu(label), label ? 60 : 160);
    };

    useEffect(() => () => clearTimeout(closeTimer.current), []);

    useEffect(() => {
        if (!mobileOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setMobileOpen(false);
            toggleRef.current?.focus();
        };
        // The menu belongs to the small layout; leaving it open would keep the page locked.
        const desktop = window.matchMedia("(min-width: 1280px)");
        const onDesktop = () => desktop.matches && setMobileOpen(false);

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);
        desktop.addEventListener("change", onDesktop);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKeyDown);
            desktop.removeEventListener("change", onDesktop);
        };
    }, [mobileOpen]);

    const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

    return (
        <>
            <AnnouncementBanner settings={settings} />

            <div className={clsx("relative z-40 hidden text-white md:block", !isHome && "bg-kama-blue-dark")}>
                <div className="container flex h-9 items-center justify-between text-[0.8125rem]">
                    <div className="flex items-center gap-6">
                        <a href={phoneHref} className="inline-flex items-center gap-2 hover:underline">
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            {settings.officePhone}
                        </a>
                        <a href={`mailto:${settings.supportEmail}`} className="hover:underline">
                            {settings.supportEmail}
                        </a>
                    </div>
                    <div className="flex items-center gap-6">
                        <Link href="/track-inquiry" prefetch={false} className="hover:underline">Track an inquiry</Link>
                        <Link href="/careers" prefetch={false} className="hover:underline">Careers</Link>
                    </div>
                </div>
            </div>

            <header
                className={clsx(
                    "sticky top-0 z-50 border-b transition-[background-color,color,border-color] duration-300",
                    overlay ? "border-white/20 text-white" : "border-border bg-white",
                    // Pulls the page up beneath the header and the contact line above it.
                    isHome && "-mb-[4.0625rem] md:-mb-[6.3125rem] xl:-mb-[6.8125rem]"
                )}
                onKeyDown={(event) => event.key === "Escape" && setOpenMenu(null)}
            >
                <div className="container flex h-16 items-center justify-between gap-6 xl:h-[4.5rem]">
                    <Link href="/" onClick={closeAll} className="shrink-0" aria-label="Al Nasir Motors, home">
                        <Image
                            src="/images/al-nasir-logo.webp"
                            alt="Al Nasir Motors"
                            width={192}
                            height={60}
                            loading={isHome || leadLogo ? "eager" : "lazy"}
                            fetchPriority={leadLogo ? "high" : undefined}
                            className={clsx("h-11 w-auto xl:h-[3.25rem]", overlay && "hidden")}
                        />
                        {isHome && (
                            <Image
                                src="/images/al-nasir-transparent.webp"
                                alt=""
                                width={192}
                                height={50}
                                loading="eager"
                                className={clsx("h-8 w-auto xl:h-9", !overlay && "hidden")}
                            />
                        )}
                    </Link>

                    <nav aria-label="Main" className="hidden h-full items-stretch xl:flex">
                        {NAV_ITEMS.map((item) => {
                            const hasMenu = Boolean(item.mega || item.children);
                            const open = openMenu === item.label;
                            return (
                                <div
                                    key={item.label}
                                    className={clsx("flex items-center", !item.mega && "relative")}
                                    onMouseEnter={() => hoverOpen(hasMenu ? item.label : null)}
                                    onMouseLeave={() => hoverOpen(null)}
                                    onBlur={(event) => {
                                        if (hasMenu && !event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
                                    }}
                                >
                                    <Link
                                        href={item.href}
                                        prefetch={false}
                                        onClick={closeAll}
                                        aria-current={isActive(item.href) ? "page" : undefined}
                                        className={clsx(
                                            "relative flex h-full items-center px-3 text-[0.9375rem] font-semibold transition-colors",
                                            overlay ? "hover:text-white/75" : "hover:text-primary",
                                            hasMenu && "pr-1",
                                            isActive(item.href) &&
                                                "text-primary after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:bg-kama-gold"
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                    {hasMenu && (
                                        <button
                                            type="button"
                                            aria-label={`${open ? "Close" : "Open"} ${item.label} menu`}
                                            aria-expanded={open}
                                            onClick={() => {
                                                clearTimeout(closeTimer.current);
                                                setOpenMenu(open ? null : item.label);
                                            }}
                                            className="mr-1 grid h-7 w-6 place-items-center"
                                        >
                                            <ChevronDown className={clsx("h-4 w-4 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
                                        </button>
                                    )}

                                    {item.mega && (
                                        <MenuPanel open={open} className="inset-x-0 max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain">
                                            <div className="container grid grid-cols-4 gap-x-8 gap-y-9 py-9">
                                                {navCategories.map((category) => (
                                                    <div key={category.slug} className="flex gap-4">
                                                        {category.image ? (
                                                            <Image
                                                                src={getStorageUrl(category.image)}
                                                                alt=""
                                                                width={80}
                                                                height={64}
                                                                className="h-16 w-20 shrink-0 rounded-[4px] bg-tint object-cover"
                                                            />
                                                        ) : (
                                                            <span aria-hidden="true" className="h-16 w-20 shrink-0 rounded-[4px] bg-tint" />
                                                        )}
                                                        <div className="min-w-0">
                                                            <Link
                                                                href={`/products/${category.slug}`}
                                                                prefetch={false}
                                                                onClick={closeAll}
                                                                className="title-sm block hover:text-primary"
                                                            >
                                                                {category.name}
                                                            </Link>
                                                            <ul className="mt-2 space-y-1">
                                                                {category.products.slice(0, MENU_MODELS).map((product) => (
                                                                    <li key={product.slug}>
                                                                        <Link
                                                                            href={`/products/${category.slug}/${product.slug}`}
                                                                            prefetch={false}
                                                                            onClick={closeAll}
                                                                            className="text-sm text-muted-foreground hover:text-primary hover:underline"
                                                                        >
                                                                            {product.name}
                                                                        </Link>
                                                                    </li>
                                                                ))}
                                                                {category.products.length > MENU_MODELS && (
                                                                    <li>
                                                                        <Link href={`/products/${category.slug}`} prefetch={false} onClick={closeAll} className="text-sm font-semibold text-primary hover:underline">
                                                                            {category.products.length - MENU_MODELS} more
                                                                        </Link>
                                                                    </li>
                                                                )}
                                                            </ul>
                                                        </div>
                                                    </div>
                                                ))}
                                                <Link
                                                    href="/products"
                                                    onClick={closeAll}
                                                    className="btn btn-outline self-start justify-self-start"
                                                >
                                                    View all products
                                                    <ArrowRight className="btn-arrow" aria-hidden="true" />
                                                </Link>
                                            </div>
                                        </MenuPanel>
                                    )}

                                    {item.children && (
                                        <MenuPanel open={open} className="-left-2 w-64">
                                            <ul className="py-3">
                                                {item.children.map((child) => (
                                                    <li key={child.href}>
                                                        <Link
                                                            href={child.href}
                                                            prefetch={false}
                                                            onClick={closeAll}
                                                            aria-current={pathname === child.href ? "page" : undefined}
                                                            className="block px-5 py-2.5 text-[0.9375rem] hover:bg-tint hover:text-primary aria-[current=page]:text-primary"
                                                        >
                                                            {child.label}
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </MenuPanel>
                                    )}
                                </div>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2">
                        <Link href="/get-quote" onClick={closeAll} className={clsx("btn hidden sm:inline-flex", overlay ? "btn-white" : "btn-primary")}>
                            {content.quoteButtonLabel}
                        </Link>
                        <button
                            ref={toggleRef}
                            type="button"
                            className="-mr-2 grid h-11 w-11 place-items-center xl:hidden"
                            onClick={() => setMobileOpen((open) => !open)}
                            aria-label={mobileOpen ? "Close menu" : "Open menu"}
                            aria-expanded={mobileOpen}
                            aria-controls="mobile-navigation"
                        >
                            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                        </button>
                    </div>
                </div>

                <nav
                    id="mobile-navigation"
                    aria-label="Mobile"
                    className={clsx(
                        "absolute inset-x-0 top-full h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain bg-white transition-[opacity,translate,visibility] duration-200 xl:hidden",
                        mobileOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
                    )}
                >
                    <ul className="container divide-y divide-border pb-28 pt-2">
                        {NAV_ITEMS.map((item) => {
                            if (!item.mega && !item.children) {
                                return (
                                    <li key={item.label}>
                                        <Link href={item.href} prefetch={false} onClick={closeAll} className="title-md block py-4">
                                            {item.label}
                                        </Link>
                                    </li>
                                );
                            }
                            return (
                                <li key={item.label}>
                                    <details className="group">
                                        <summary className="title-md flex cursor-pointer list-none items-center justify-between py-4 [&::-webkit-details-marker]:hidden">
                                            {item.label}
                                            <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" />
                                        </summary>
                                        <ul className="pb-4">
                                            {item.mega && (
                                                <li>
                                                    <Link href={item.href} onClick={closeAll} className="block py-2.5 font-semibold text-primary">
                                                        View all products
                                                    </Link>
                                                </li>
                                            )}
                                            {(item.mega
                                                ? navCategories.map((category) => ({ label: category.name, href: `/products/${category.slug}` }))
                                                : item.children ?? []
                                            ).map((child) => (
                                                <li key={child.href}>
                                                    <Link href={child.href} prefetch={false} onClick={closeAll} className="block py-2.5">
                                                        {child.label}
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </details>
                                </li>
                            );
                        })}
                        <li className="space-y-3 pt-6">
                            <Link href="/get-quote" onClick={closeAll} className="btn btn-primary w-full">
                                {content.quoteButtonLabel}
                            </Link>
                            <a href={phoneHref} className="btn btn-outline w-full">
                                <Phone aria-hidden="true" />
                                {settings.officePhone}
                            </a>
                            <Link href="/track-inquiry" prefetch={false} onClick={closeAll} className="link block py-2 text-center">
                                Track an inquiry
                            </Link>
                        </li>
                    </ul>
                </nav>
            </header>
        </>
    );
};

function MenuPanel({ open, className, children }: { open: boolean; className?: string; children: React.ReactNode }) {
    return (
        <div
            className={clsx(
                "absolute top-full border border-border bg-white shadow-[0_24px_48px_-24px_hsl(var(--kama-blue-dark)/0.35)] transition-[opacity,translate,visibility] duration-200 ease-out",
                open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1.5 opacity-0",
                className
            )}
        >
            {children}
        </div>
    );
}

export default memo(Header);
