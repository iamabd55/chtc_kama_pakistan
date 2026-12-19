import { getSiteContent } from "@/lib/supabase/siteContentServer";
import Image from "next/image";
import Link from "next/link";
import { Download, WhatsApp, ChevronRight, ArrowRight } from "@/components/site/icons";
import { notFound, redirect } from "next/navigation";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getStorageUrl } from "@/lib/supabase/storage";
import type { Product, Category } from "@/lib/supabase/types";
import PageHero from "@/components/site/PageHero";
import ProductCard, { BRAND_LABELS } from "@/components/site/ProductCard";
import ProductGallery from "@/components/products/ProductGallery";
import OfficialBrandBadge, { isOfficialBrand } from "@/components/site/OfficialBrandBadge";
import ProductInquiryForm from "@/components/products/ProductInquiryForm";
import { absoluteUrl, buildPageMetadata } from "@/lib/seo";
import { PRODUCT_3D_VIEWERS } from "@/lib/spotlight";
import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/lib/supabase/publicSettings";

export const revalidate = 60;

interface PageProps {
    params: Promise<{ category: string; slug: string }>;
}

export async function generateStaticParams() {
    const supabase = createPublicServerClient();
    const { data } = await supabase
        .from("products")
        .select("slug, category:categories(slug)")
        .eq("is_active", true)
        .neq("brand", "joylong")
        .limit(60);

    return (data ?? []).flatMap((product) => {
        const category = Array.isArray(product.category) ? product.category[0] : product.category;
        if (!category?.slug || !product.slug) {
            return [];
        }

        return [{ category: category.slug, slug: product.slug }];
    });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { category, slug } = await params;
    const supabase = createPublicServerClient();

    const { data: product } = await supabase
        .from("products")
        .select("name, meta_title, meta_desc, short_description, thumbnail")
        .eq("slug", slug)
        .single();

    if (!product) return { title: "Product Not Found" };

    const title = product.meta_title ?? `${product.name} - Al Nasir Motors Pakistan`;
    const description = product.meta_desc ?? product.short_description ?? `Learn more about the ${product.name}.`;

    return buildPageMetadata({
        title,
        description,
        path: `/products/${category}/${slug}`,
        image: product.thumbnail ? getStorageUrl(product.thumbnail) : undefined,
        imageAlt: product.name,
    });
}

const IMAGE_FILE = /\.(png|jpe?g|webp|avif)$/i;
const SEAT_LAYOUT_FILE = /seat-layout-diagram\.(png|jpe?g|webp|avif)$/i;

/** Storage folder that holds a product's files, taken from the thumbnail path. */
function getStorageFolder(thumbnail: string): string | null {
    if (!thumbnail || /^https?:\/\//i.test(thumbnail)) return null;
    const index = thumbnail.lastIndexOf("/");
    return index > 0 ? thumbnail.slice(0, index) : null;
}

function getImageLabel(path: string): string {
    const filename = path.split("/").pop() ?? "image";
    const withoutExt = filename.replace(/\.[^/.]+$/, "");
    return withoutExt
        .replace(/[-_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default async function ProductDetailPage({ params }: PageProps) {
    const { category: categorySlug, slug } = await params;
    const supabase = createPublicServerClient();

    // Fetch product with category
    const { data: productData } = await supabase
        .from("products")
        .select("*, category:categories(*)")
        .eq("slug", slug)
        .single();

    if (!productData) notFound();

    const product = productData as Product & { category: Category };

    if (product.brand === "joylong") {
        redirect("/brands/joylong");
    }
    const [siteSettings, { product: copy }] = await Promise.all([getPublicSiteSettings(), getSiteContent("messages")]);
    const whatsappNumber = String(siteSettings?.whatsapp_number ?? "").replace(/[^\d]/g, "");
    const whatsappHref = whatsappNumber
        ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello, I would like to know more about the ${product.name}.`)}`
        : null;

    // Parse specs
    const specs = product.specs as Record<string, string | number>;
    const specEntries = Object.entries(specs);

    // Fetch related products (same category, different product)
    const { data: relatedData } = await supabase
        .from("products")
        .select("id, name, slug, brand, thumbnail, short_description, model_year, is_featured")
        .eq("category_id", product.category_id)
        .eq("is_active", true)
        .neq("brand", "joylong")
        .neq("id", product.id)
        .limit(3);

    const related = (relatedData ?? []) as Pick<Product, "id" | "name" | "slug" | "brand" | "thumbnail" | "short_description" | "model_year" | "is_featured">[];

    const dbExtraImages = Array.from(new Set((product.images ?? []).filter(Boolean)));
    const storageFolder = getStorageFolder(product.thumbnail);

    let storageImageNames: string[] = [];
    if (storageFolder) {
        const { data: storageFiles } = await supabase.storage
            .from("images")
            .list(storageFolder, {
                limit: 100,
                sortBy: { column: "name", order: "asc" },
            });
        storageImageNames = (storageFiles ?? []).map((file) => file.name).filter((name) => IMAGE_FILE.test(name));
    }

    const seatLayoutName = storageImageNames.find((name) => SEAT_LAYOUT_FILE.test(name));
    const seatLayoutImagePath = storageFolder && seatLayoutName ? `${storageFolder}/${seatLayoutName}` : null;

    const thumbnailName = product.thumbnail.split("/").pop()?.toLowerCase();
    const storageExtraImagePaths =
        dbExtraImages.length === 0 && storageFolder
            ? storageImageNames
                  .filter((name) => {
                      const lower = name.toLowerCase();
                      if (thumbnailName && lower === thumbnailName) return false;
                      if (/-main\.(png|jpe?g|webp|avif)$/i.test(lower)) return false;
                      return name !== seatLayoutName;
                  })
                  .map((name) => `${storageFolder}/${name}`)
            : [];

    const galleryExtraImages = dbExtraImages.length > 0 ? dbExtraImages : storageExtraImagePaths;
    const viewer3d = PRODUCT_3D_VIEWERS[product.slug];

    const brandLabel = BRAND_LABELS[product.brand] ?? product.brand;
    const productUrl = absoluteUrl(`/products/${categorySlug}/${product.slug}`);
    const schemaName = brandLabel && !product.name.toLowerCase().includes(brandLabel.toLowerCase())
        ? `${brandLabel} ${product.name}`
        : product.name;
    const schemaImages = Array.from(new Set([product.thumbnail, ...galleryExtraImages].filter(Boolean).map((img) => getStorageUrl(img))));
    // Google rejects Product markup that has no offer, review or rating, and prices are
    // on request, so describe the page instead. Use Product once real prices are shown here.
    const pageSchema = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: schemaName,
        description: product.meta_desc ?? product.short_description ?? `Learn more about the ${schemaName}.`,
        ...(schemaImages.length > 0 ? { primaryImageOfPage: { "@type": "ImageObject", url: schemaImages[0] }, image: schemaImages } : {}),
        about: { "@type": "Brand", name: brandLabel },
        url: productUrl,
    };
    const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "Products", item: absoluteUrl("/products") },
            { "@type": "ListItem", position: 3, name: product.category?.name ?? "Products", item: absoluteUrl(`/products/${categorySlug}`) },
            { "@type": "ListItem", position: 4, name: product.name, item: productUrl },
        ],
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema).replace(/</g, "\\u003c") }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c") }} />
            <PageHero
                compact
                title={product.name}
                text={product.short_description}
                back={{ href: `/products/${categorySlug}`, label: `Back to ${product.category?.name ?? "products"}` }}
                meta={
                    <>
                        {isOfficialBrand(product.brand)
                            ? <OfficialBrandBadge brand={product.brand} />
                            : <span>{BRAND_LABELS[product.brand] ?? product.brand}</span>}
                        {product.model_year && <span>Model {product.model_year}</span>}
                        {product.is_featured && <span className="tag tag-gold">Featured</span>}
                    </>
                }
            />

            <section className="section-sm pt-3">
                <div className="container">
                    <nav aria-label="Breadcrumb" className="mb-3 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
                        <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <li><Link href="/products" className="link">Products</Link></li>
                            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
                            <li><Link href={`/products/${categorySlug}`} className="link" prefetch={false}>{product.category?.name}</Link></li>
                            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
                            <li aria-current="page" className="font-semibold text-foreground">{product.name}</li>
                        </ol>
                    </nav>

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-8">
                        <div>
                            <ProductGallery
                                thumbnail={getStorageUrl(product.thumbnail)}
                                images={galleryExtraImages.map((img) => getStorageUrl(img))}
                                name={product.name}
                            />
                        </div>

                        <aside className="lg:sticky lg:top-28 lg:self-start">
                            <div className="panel space-y-4 p-4 md:p-5">
                                <h2 className="display title-md">{copy.panelTitle}</h2>
                                <div className="grid gap-2 sm:grid-cols-2 [&>:first-child]:col-span-full [&>:last-child:nth-child(even)]:col-span-full [&>*]:px-2">
                                    <Link href={`/get-quote?product=${product.slug}`} className="btn btn-primary w-full" prefetch={false}>
                                        Get a quote
                                        <ArrowRight className="btn-arrow" aria-hidden="true" />
                                    </Link>
                                    <a href="#product-inquiry" className="btn btn-outline w-full">
                                        Ask a question
                                    </a>
                                    {whatsappHref && (
                                        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-outline w-full">
                                            <WhatsApp aria-hidden="true" />
                                            WhatsApp
                                            <span className="sr-only"> (opens in a new tab)</span>
                                        </a>
                                    )}
                                    {product.brochure_url && (
                                        <a href={product.brochure_url} target="_blank" rel="noopener noreferrer" className="btn btn-outline w-full">
                                            <Download aria-hidden="true" />
                                            Download brochure
                                            <span className="sr-only"> (opens in a new tab)</span>
                                        </a>
                                    )}
                                </div>
                                <p className="border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">
                                    {copy.panelText}
                                </p>

                                {product.features.length > 0 && (
                                    <div className="border-t border-border pt-4">
                                        <h3 className="display title-sm mb-3">Key features</h3>
                                        <ul className="space-y-1.5">
                                            {product.features.map((feature, i) => (
                                                <li key={i} className="flex items-start gap-3 text-[0.9375rem]">
                                                    <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-primary" aria-hidden="true" />
                                                    {feature}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </aside>
                    </div>

                    {galleryExtraImages.length > 0 && (
                        <div className="mt-8 md:mt-10">
                            <h2 data-words className="display title-lg">{copy.galleryTitle}</h2>
                            <p className="lede mt-3 max-w-3xl">{copy.galleryText.replace("{name}", product.name)}</p>
                            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-3 md:gap-5">
                                {galleryExtraImages.map((path) => (
                                    <figure key={path} className="min-w-0">
                                        <div className="panel relative aspect-[4/3] w-full md:aspect-[16/10]">
                                            <Image
                                                src={getStorageUrl(path)}
                                                alt={`${product.name} ${getImageLabel(path)}`}
                                                fill
                                                className="object-contain p-1"
                                                sizes="(max-width: 767px) 50vw, (max-width: 1280px) 33vw, 392px"
                                                loading="lazy"
                                            />
                                        </div>
                                        <figcaption className="mt-1.5 wrap-anywhere text-sm text-muted-foreground">{getImageLabel(path)}</figcaption>
                                    </figure>
                                ))}
                            </div>
                        </div>
                    )}

                    {viewer3d && (
                        <div className="mt-8 md:mt-10">
                            <h2 data-words className="display title-lg">Explore in 3D</h2>
                            <div className="panel relative mt-4 w-full overflow-hidden">
                                <iframe
                                    src={viewer3d.src}
                                    title={viewer3d.title}
                                    loading="lazy"
                                    className="block w-full"
                                    style={{ height: "clamp(340px, 58vw, 620px)", width: "100%", border: 0 }}
                                />
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground">Interactive visual approximation. Drag to rotate. Final specification may vary.</p>
                        </div>
                    )}

                    {seatLayoutImagePath && (
                        <div className="mt-8 md:mt-10">
                            <h2 className="display title-lg">{product.name} seat layout</h2>
                            <p className="lede mt-3 max-w-3xl">{copy.seatLayoutText}</p>
                            <div className="relative mt-4 aspect-[21/9] max-h-80 w-full overflow-hidden rounded-[8px] border border-border bg-white">
                                <Image
                                    src={getStorageUrl(seatLayoutImagePath)}
                                    alt={`${product.name} seat layout diagram`}
                                    fill
                                    className="object-contain p-1"
                                    sizes="100vw"
                                    loading="lazy"
                                />
                            </div>
                        </div>
                    )}

                    {specEntries.length > 0 && (
                        <div className="mt-8 md:mt-10">
                            <h2 data-words className="display title-lg">Specifications</h2>
                            <dl className="mt-4 wrap-anywhere border-t border-border md:columns-2 md:gap-x-12">
                                {specEntries.map(([key, value]) => (
                                    <div key={key} className="grid break-inside-avoid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-border py-2.5">
                                        <dt className="text-[0.9375rem] font-semibold capitalize">{key.replace(/_/g, " ")}</dt>
                                        <dd className="break-words text-[0.9375rem] text-muted-foreground">{String(value)}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}

                    {related.length > 0 && (
                        <div className="mt-8 md:mt-10">
                            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                                <h2 className="display title-lg">More in {product.category?.name}</h2>
                                <Link href={`/products/${categorySlug}`} className="link inline-flex min-h-11 items-center" prefetch={false}>
                                    View all
                                </Link>
                            </div>
                            <div data-rise className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {related.map((rel) => (
                                    <ProductCard key={rel.id} product={rel} href={`/products/${categorySlug}/${rel.slug}`} categoryName={product.category?.name} />
                                ))}
                            </div>
                        </div>
                    )}

                    <div id="product-inquiry" className="mt-8 scroll-mt-28 md:mt-10">
                        <div className="panel grid grid-cols-1 gap-5 p-4 md:gap-8 md:p-6 lg:grid-cols-[1fr_1.4fr]">
                            <div>
                                <h2 className="display title-lg">{copy.inquiryTitle}</h2>
                                <p className="lede mt-4">
                                    {copy.inquiryText}{" "}
                                    <Link href={`/get-quote?product=${product.slug}`} className="link" prefetch={false}>Get a quote</Link>
                                </p>
                            </div>
                            <ProductInquiryForm
                                productId={product.id}
                                productSlug={product.slug}
                                returnUrl={`/products/${categorySlug}/${product.slug}`}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
