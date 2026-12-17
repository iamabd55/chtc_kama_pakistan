import Link from "next/link";
import Image from "next/image";
import { Facebook, Mail, MapPin, Phone, Instagram, LinkedIn, YouTube, type SiteIcon } from "@/components/site/icons";
import type { PublicSiteSettings } from "@/lib/siteSettings";
import type { SiteContent } from "@/lib/siteContent";

const SOCIALS: { key: string; label: string; icon: SiteIcon }[] = [
    { key: "facebook", label: "Facebook", icon: Facebook },
    { key: "instagram", label: "Instagram", icon: Instagram },
    { key: "linkedin", label: "LinkedIn", icon: LinkedIn },
    { key: "youtube", label: "YouTube", icon: YouTube },
];

const LINK_GROUPS = [
    {
        title: "Vehicles",
        links: [
            { label: "Products", href: "/products" },
            { label: "CHTC brands", href: "/brands" },
            { label: "Fabrication", href: "/fabrication" },
            { label: "Get a quote", href: "/get-quote" },
        ],
    },
    {
        title: "Support",
        links: [
            { label: "Find a dealer", href: "/find-dealer" },
            { label: "After sales", href: "/after-sales" },
            { label: "Track an inquiry", href: "/track-inquiry" },
            { label: "Contact", href: "/contact" },
        ],
    },
    {
        title: "Company",
        wideOnMobile: true,
        links: [
            { label: "About", href: "/about" },
            { label: "Quality and certifications", href: "/about/certifications" },
            { label: "News and events", href: "/news" },
            { label: "Gallery", href: "/gallery" },
            { label: "Testimonials", href: "/testimonials" },
            { label: "Careers", href: "/careers" },
        ],
    },
];

interface FooterProps {
    settings: PublicSiteSettings;
    content: SiteContent["global"];
}

const Footer = ({ settings, content }: FooterProps) => {
    const socials = SOCIALS.filter((item) => settings.socialLinks[item.key]);

    return (
        <footer className="border-t border-border bg-tint">
            <div className="container grid gap-6 py-8 xl:grid-cols-[1fr_2.2fr] xl:gap-10">
                <div>
                    <Image
                        src="/images/al-nasir-logo.webp"
                        alt="Al Nasir Motors"
                        width={192}
                        height={60}
                        loading="lazy"
                        className="h-12 w-auto md:h-14"
                    />
                    <p className="title-sm mt-2">{settings.companyTagline}</p>
                    {content.companyBlurb && (
                        <p className="mt-2 max-w-2xl text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
                            {content.companyBlurb}
                        </p>
                    )}
                    {socials.length > 0 && (
                        <ul className="mt-4 flex gap-2">
                            {socials.map(({ key, label, icon: Icon }) => (
                                <li key={key}>
                                    <a
                                        href={settings.socialLinks[key]}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={label}
                                        className="grid h-11 w-11 place-items-center rounded-[4px] bg-primary text-white transition-colors hover:bg-kama-blue-dark"
                                    >
                                        <Icon className="h-5 w-5" aria-hidden="true" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-[1fr_1fr_1.2fr_1.6fr]">
                    {LINK_GROUPS.map((group) => (
                        <div key={group.title} className={group.wideOnMobile ? "max-md:col-span-2" : undefined}>
                            <h2 className="title-sm">{group.title}</h2>
                            <ul className={`mt-1 text-[0.9375rem] ${group.wideOnMobile ? "max-md:grid max-md:grid-cols-2 max-md:gap-x-4" : ""}`}>
                                {group.links.map((link) => (
                                    <li key={link.href}>
                                        <Link
                                            href={link.href}
                                            prefetch={false}
                                            className="inline-flex min-h-11 items-center py-1 text-muted-foreground hover:text-primary hover:underline"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    <address className="col-span-2 min-w-0 not-italic wrap-anywhere md:col-span-1">
                        <h2 className="title-sm">Visit or call</h2>
                        <div className="mt-3 text-[0.9375rem] text-muted-foreground">
                            <p className="flex gap-2.5 text-pretty"><MapPin className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{settings.officeAddress}</p>
                            <p>
                                <a href={`tel:${settings.officePhone.replace(/[^+\d]/g, "")}`} className="inline-flex min-h-11 items-center gap-2.5 hover:text-primary hover:underline">
                                    <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                    {settings.officePhone}
                                </a>
                            </p>
                            <p>
                                <a href={`mailto:${settings.supportEmail}`} className="inline-flex min-h-11 max-w-full items-center gap-2.5 hover:text-primary hover:underline">
                                    <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                    {settings.supportEmail}
                                </a>
                            </p>
                        </div>
                    </address>
                </div>
            </div>

            <div className="border-t border-border">
                <div className="container flex flex-col gap-1 py-2 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:pr-24 2xl:pr-8">
                    <p>{settings.footerText}</p>
                    <div className="flex flex-wrap gap-x-4 max-md:pr-14">
                        <Link href="/privacy" prefetch={false} className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Privacy policy</Link>
                        <Link href="/terms" prefetch={false} className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Terms of service</Link>
                        <Link href="/admin/dashboard" prefetch={false} className="inline-flex min-h-11 items-center hover:text-primary hover:underline">Admin panel</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
