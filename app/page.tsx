import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import HeroSection, { type HeroSlide } from "@/components/home/HeroSection";
import ProductSpotlight, { getSpotlightProducts } from "@/components/home/ProductSpotlight";
import RangeSection, { type RangeCategory } from "@/components/home/RangeSection";
import ClientLogos from "@/components/site/ClientLogos";
import BrandsSection from "@/components/home/BrandsSection";
import WhySection from "@/components/home/WhySection";
import FabricationSection from "@/components/home/FabricationSection";
import CTASection from "@/components/home/CTASection";
import TestimonialsSection from "@/components/testimonials/TestimonialsSection";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getStorageUrl } from "@/lib/supabase/storage";
import { getPublicSiteSettings } from "@/lib/supabase/publicSettings";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import { fetchClients } from "@/lib/leadership";
import { getHomeDealers, getNavigation, getTestimonials } from "@/lib/public-data";

// The root layout's title template does not apply to a page in the same segment, so this title is written out in full.
export const metadata: Metadata = {
    ...buildPageMetadata({
        title: "CHTC KAMA Trucks, Vans, EV Trucks & Buses",
        description: "Official KAMA vans and trucks in Pakistan: the KAMA SP7 14-seater van, SP6 11-seater van, X63 2-ton truck, mini trucks, electric trucks, dumpers and buses. Get the latest price.",
        path: "/",
    }),
    title: "Al Nasir Motors Pakistan | CHTC KAMA Trucks, Vans, EV Trucks & Buses",
};

export const revalidate = 300;

const resolveHeroImage = (value: string) => {
    if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/")) {
        // Auto-apply Cloudinary optimization if it's a Cloudinary URL
        if (value.includes("res.cloudinary.com") && !value.includes("/f_auto") && !value.includes("/q_auto")) {
            return value.replace("/upload/", "/upload/f_auto,q_auto/");
        }
        return value;
    }
    return getStorageUrl(value);
};

/** Photos in the "hero" storage folder stand in until slides are added in Admin > Site Settings. */
async function fetchStorageSlides(): Promise<HeroSlide[]> {
    const { data } = await createPublicServerClient()
        .storage.from("images")
        .list("hero", { sortBy: { column: "name", order: "asc" } });

    return (data ?? [])
        .filter((file) => !file.name.startsWith("."))
        .map((file) => ({
            src: getStorageUrl(`hero/${file.name}`),
            alt: `Al Nasir Motors, ${file.name.replace(/\.[^.]+$/, "").replace(/-/g, " ")}`,
            title: "",
            subtitle: "",
            ctaText: "",
            ctaLink: "",
        }));
}

export default async function HomePage() {
    const [settings, home, labels, fabrication, categoryRows, dealers, testimonials, clients, spotlight] = await Promise.all([
        getPublicSiteSettings(),
        getSiteContent("home"),
        getSiteContent("global"),
        getSiteContent("fabrication"),
        getNavigation().catch(() => []),
        getHomeDealers().catch(() => []),
        getTestimonials(3).catch(() => []),
        fetchClients(),
        getSpotlightProducts().catch(() => []),
    ]);

    const configuredSlides: HeroSlide[] = (settings?.hero_slides ?? [])
        .filter((slide) => Boolean(slide?.imageUrl))
        .map((slide, index) => ({
            src: resolveHeroImage(slide.imageUrl),
            alt: slide.title || `Al Nasir Motors commercial vehicles, photo ${index + 1}`,
            title: slide.title ?? "",
            subtitle: slide.subtitle ?? "",
            ctaText: slide.ctaText ?? "",
            ctaLink: slide.ctaLink ?? "",
        }));

    const slides = configuredSlides.length > 0 ? configuredSlides : await fetchStorageSlides();

    const categories: RangeCategory[] = (categoryRows ?? [])
        .map(({ products, ...category }) => ({
            ...category,
            count: products.filter((product) => product.is_active && product.brand !== "joylong").length,
        }))
        .filter((category) => category.count > 0);

    return (
        <>
            <HeroSection slides={slides} content={home} categories={categories.map(({ name, slug }) => ({ name, slug }))} />
            <ProductSpotlight products={spotlight} whatsappNumber={settings?.whatsapp_number} />
            <ClientLogos title={home.clientsTitle} text={home.clientsText} clients={clients} />
            <RangeSection categories={categories} content={home} />
            <BrandsSection content={home} />
            <WhySection content={home} />
            <FabricationSection content={home} services={fabrication.services} />
            {testimonials.length > 0 && (
                <TestimonialsSection
                    items={testimonials}
                    variant="home"
                    title={home.testimonialsTitle}
                    text={home.testimonialsText}
                />
            )}
            <CTASection content={home} labels={labels} dealers={dealers ?? []} />
        </>
    );
}
