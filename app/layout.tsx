import type { Metadata } from "next";
import "./globals.css";
import Footer from "@/components/Footer";
import { absoluteUrl, DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/seo";
import ScrollProgress from "@/components/ScrollProgress";
import ConditionalLayout from "@/components/ConditionalLayout";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { Albert_Sans, DM_Sans } from "next/font/google";
import { normalizeSiteSettings } from "@/lib/siteSettings";
import { getPublicSiteSettings } from "@/lib/supabase/publicSettings";
import { getNavigation } from "@/lib/public-data";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import type { NavCategory } from "@/components/Header";

const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
    : null;

// One variable family for the whole public site.
const albertSans = Albert_Sans({
    subsets: ["latin"],
    variable: "--font-albert",
    display: "swap",
});

// Only the admin panel uses DM Sans, so public visitors should not preload it.
const dmSans = DM_Sans({
    subsets: ["latin"],
    variable: "--font-dm-sans",
    display: "swap",
    preload: false,
});

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    icons: {
        icon: "/favicon.ico",
    },
    title: {
        default: "Al Nasir Motors Pakistan - Commercial Vehicles",
        template: "%s | Al Nasir Motors Pakistan",
    },
    description: "Al Nasir Motors Pakistan - your trusted partner for commercial vehicles. Light trucks, heavy trucks, vans, buses and special vehicles.",
    applicationName: "Al Nasir Motors Pakistan",
    category: "Automotive",
    keywords: [
        "Al Nasir Motors Pakistan",
        "commercial vehicles Pakistan",
        "mini truck Pakistan",
        "light truck Pakistan",
        "dumper truck Pakistan",
        "EV truck Pakistan",
        "bus Pakistan",
        "find dealer Pakistan",
    ],
    openGraph: {
        type: "website",
        locale: "en_PK",
        url: "/",
        siteName: "Al Nasir Motors Pakistan",
        title: "Al Nasir Motors Pakistan - Commercial Vehicles",
        description: "Explore Al Nasir Motors Pakistan lineup including mini trucks, light trucks, EV trucks, buses, and special-purpose vehicles.",
        images: [
            {
                url: DEFAULT_OG_IMAGE,
                width: 1200,
                height: 630,
                alt: "Al Nasir Motors Pakistan commercial vehicles",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Al Nasir Motors Pakistan - Commercial Vehicles",
        description: "Explore Al Nasir Motors Pakistan lineup including mini trucks, light trucks, EV trucks, buses, and special-purpose vehicles.",
        images: [DEFAULT_OG_IMAGE],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
        },
    },
};

export const revalidate = 300;

export default async function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [initialSettings, globalContent, rawCategories] = await Promise.all([
        getPublicSiteSettings().then(normalizeSiteSettings),
        getSiteContent("global"),
        getNavigation().catch(() => []),
    ]);

    // Navigation lists every active category that has something to show.
    const navCategories: NavCategory[] = (rawCategories ?? [])
        .map((category) => ({
            name: category.name,
            slug: category.slug,
            image: category.image,
            products: category.products
                .filter((product) => product.is_active && product.brand !== "joylong")
                .map(({ name, slug }) => ({ name, slug }))
                .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })),
        }))
        .filter((category) => category.products.length > 0);

    const organizationSchema = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Al Nasir Motors Pakistan",
        url: SITE_URL,
        logo: {
            "@type": "ImageObject",
            url: absoluteUrl("/images/logo.webp"),
            width: 300,
            height: 60,
        },
        email: initialSettings.supportEmail,
        telephone: initialSettings.officePhone,
        address: {
            "@type": "PostalAddress",
            streetAddress: initialSettings.officeAddress,
            addressLocality: "Lahore",
            addressRegion: "Punjab",
            addressCountry: "PK",
        },
        sameAs: Object.values(initialSettings.socialLinks),
    };

    // WebSite schema - enables the Google Sitelinks Search Box
    const webSiteSchema = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Al Nasir Motors Pakistan",
        description: "Your trusted partner for commercial vehicles in Pakistan - mini trucks, light trucks, EV trucks, buses and special-purpose vehicles.",
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
            "@type": "SearchAction",
            target: {
                "@type": "EntryPoint",
                urlTemplate: `${SITE_URL}/products?q={search_term_string}`,
            },
            "query-input": "required name=search_term_string",
        },
    };

    // SiteNavigationElement schema - signals Google which pages should
    // appear as sitelinks under the main search result
    const navSchema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Al Nasir Motors Pakistan - Main Navigation",
        itemListElement: [
            {
                "@type": "SiteNavigationElement",
                position: 1,
                name: "Products",
                description: "Browse our full lineup of mini trucks, light trucks, EV trucks and buses.",
                url: absoluteUrl("/products"),
            },
            {
                "@type": "SiteNavigationElement",
                position: 2,
                name: "Find a Dealer",
                description: "Locate your nearest Al Nasir Motors authorized dealer across Pakistan.",
                url: absoluteUrl("/find-dealer"),
            },
            {
                "@type": "SiteNavigationElement",
                position: 3,
                name: "Get a Quote",
                description: "Request a price quote for any commercial vehicle in our range.",
                url: absoluteUrl("/get-quote"),
            },
            {
                "@type": "SiteNavigationElement",
                position: 4,
                name: "After Sales",
                description: "Spare parts, scheduled maintenance, warranty and service appointments.",
                url: absoluteUrl("/after-sales"),
            },
            {
                "@type": "SiteNavigationElement",
                position: 5,
                name: "CHTC Brands",
                description: "Explore KAMA, Kinwin and Joylong brand lineups available in Pakistan.",
                url: absoluteUrl("/brands"),
            },
            {
                "@type": "SiteNavigationElement",
                position: 6,
                name: "Contact Us",
                description: "Get in touch with our team via phone, email, WhatsApp, or our contact form.",
                url: absoluteUrl("/contact"),
            },
        ],
    };

    // LocalBusiness schema - improves the Google Knowledge Panel
    const localBusinessSchema = {
        "@context": "https://schema.org",
        "@type": "AutoDealer",
        "@id": `${SITE_URL}/#localbusiness`,
        name: "Al Nasir Motors Pakistan",
        url: SITE_URL,
        telephone: initialSettings.officePhone || "+92 300 8665 060",
        email: initialSettings.supportEmail || "izhar@alnasirmotors.com",
        image: absoluteUrl("/images/logo.webp"),
        logo: absoluteUrl("/images/logo.webp"),
        address: {
            "@type": "PostalAddress",
            streetAddress: initialSettings.officeAddress || "19-KM Multan Road",
            addressLocality: "Lahore",
            addressRegion: "Punjab",
            addressCountry: "PK",
        },
        openingHoursSpecification: [
            {
                "@type": "OpeningHoursSpecification",
                dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                opens: "09:00",
                closes: "18:00",
            },
            {
                "@type": "OpeningHoursSpecification",
                dayOfWeek: ["Saturday"],
                opens: "09:00",
                closes: "14:00",
            },
        ],
        priceRange: "$$",
        currenciesAccepted: "PKR",
        paymentAccepted: "Cash, Bank Transfer",
        areaServed: {
            "@type": "Country",
            name: "Pakistan",
        },
    };

    return (
        <html
            lang="en"
            className={`${albertSans.variable} ${dmSans.variable}`}
            suppressHydrationWarning
        >
            <head>
                {/* Preconnect to external resources for performance */}
                {supabaseOrigin && <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />}
                {supabaseOrigin && <link rel="dns-prefetch" href={supabaseOrigin} />}
            </head>
            <body>
                {/* Structured Data - all four schemas for maximum Google rich result coverage */}
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }} />
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(navSchema) }} />
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }} />
                <GoogleAnalytics />
                <ScrollProgress />
                <ConditionalLayout
                    initialSettings={initialSettings}
                    content={globalContent}
                    navCategories={navCategories}
                    footer={<Footer settings={initialSettings} content={globalContent} />}
                >
                    {children}
                </ConditionalLayout>
            </body>
        </html>
    );
}

