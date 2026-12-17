"use client";

import { BRAND_LABELS } from "@/components/site/ProductCard";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ExternalLink, MapPin, WhatsApp, Phone, Search } from "@/components/site/icons";
import type { Dealer } from "@/lib/supabase/types";

const MapLoading = () => <div className="skeleton h-full w-full rounded-none" role="status" aria-label="Loading map" />;

const DealerLeafletMap = dynamic(() => import("@/components/find-dealer/DealerLeafletMap"), { ssr: false, loading: MapLoading });
const DealerGoogleMap = dynamic(() => import("@/components/find-dealer/DealerGoogleMap"), { ssr: false, loading: MapLoading });

interface DealerDirectoryProps {
    dealers: Dealer[];
}

const PROVINCE_ORDER: Dealer["province"][] = ["Punjab", "Sindh", "KPK", "Balochistan", "AJK", "GB", "ICT"];

const DEALER_TYPE_LABELS: Record<Dealer["dealer_type"], string> = {
    sales: "Sales",
    service: "Service",
    both: "Sales and service",
};
const DEALER_TYPE_ORDER: Dealer["dealer_type"][] = ["sales", "service", "both"];

export default function DealerDirectory({ dealers }: DealerDirectoryProps) {
    const hasGoogleMapsKey = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);
    const mapFrame = useRef<HTMLDivElement>(null);
    const [showMap, setShowMap] = useState(false);

    useEffect(() => {
        if (!mapFrame.current) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            setShowMap(true);
        }, { rootMargin: "300px" });
        observer.observe(mapFrame.current);
        return () => observer.disconnect();
    }, []);

    const [query, setQuery] = useState("");
    const [province, setProvince] = useState<string>("all");
    const [dealerType, setDealerType] = useState<string>("all");
    const [city, setCity] = useState<string>("all");

    const provinces = useMemo(() => PROVINCE_ORDER.filter((p) => dealers.some((d) => d.province === p)), [dealers]);
    const types = useMemo(() => DEALER_TYPE_ORDER.filter((t) => dealers.some((d) => d.dealer_type === t)), [dealers]);

    // Everything except the city filter, so the city chips keep their counts while one is selected.
    const beforeCity = useMemo(() => {
        const q = query.trim().toLowerCase();
        return dealers.filter((d) => {
            if (province !== "all" && d.province !== province) return false;
            if (dealerType !== "all" && d.dealer_type !== dealerType) return false;
            if (!q) return true;
            return d.name.toLowerCase().includes(q) || d.city.toLowerCase().includes(q) || d.province.toLowerCase().includes(q);
        });
    }, [dealers, province, dealerType, query]);

    const cityStats = useMemo(() => {
        const counts = new Map<string, number>();
        for (const dealer of beforeCity) counts.set(dealer.city, (counts.get(dealer.city) ?? 0) + 1);
        return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    }, [beforeCity]);

    const activeCity = city !== "all" && cityStats.some(([name]) => name === city) ? city : "all";
    const filtered = useMemo(
        () => (activeCity === "all" ? beforeCity : beforeCity.filter((d) => d.city === activeCity)),
        [beforeCity, activeCity]
    );

    const mappableDealers = useMemo(() => filtered.filter((d) => d.lat != null && d.lng != null), [filtered]);

    const mapCenter: [number, number] = useMemo(() => {
        if (mappableDealers.length === 0) return [30.3753, 69.3451];
        const lat = mappableDealers.reduce((sum, d) => sum + Number(d.lat), 0) / mappableDealers.length;
        const lng = mappableDealers.reduce((sum, d) => sum + Number(d.lng), 0) / mappableDealers.length;
        return [lat, lng];
    }, [mappableDealers]);

    return (
        <section className="section-sm pt-5 md:pt-8">
            <div className="container">
                <div className="grid grid-cols-1 gap-3 min-[24.375rem]:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr] md:gap-4">
                    <div className="min-[24.375rem]:col-span-2 md:col-span-1">
                        <label htmlFor="dealer-search" className="field-label">Search dealers</label>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                            <input
                                id="dealer-search"
                                type="search"
                                placeholder="City or dealer name"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="field pl-10"
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="dealer-province" className="field-label">Province</label>
                        <select id="dealer-province" value={province} onChange={(e) => setProvince(e.target.value)} className="field pl-2 text-sm sm:pl-4">
                            <option value="all">All provinces</option>
                            {provinces.map((p) => (
                                <option key={p} value={p}>{p}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="dealer-type" className="field-label">Dealer type</label>
                        <select id="dealer-type" value={dealerType} onChange={(e) => setDealerType(e.target.value)} className="field pl-2 text-sm sm:pl-4">
                            <option value="all">All dealer types</option>
                            {types.map((t) => (
                                <option key={t} value={t}>{DEALER_TYPE_LABELS[t]}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {cityStats.length > 0 && (
                    <div role="group" aria-label="Filter by city" className="mt-4 flex flex-wrap gap-2">
                        <button type="button" className="chip min-h-11 gap-1 px-2 sm:gap-2 sm:px-3" aria-pressed={activeCity === "all"} onClick={() => setCity("all")}>
                            All cities
                        </button>
                        {cityStats.map(([name, count]) => (
                            <button key={name} type="button" className="chip min-h-11 gap-1 px-2 sm:gap-2 sm:px-3" aria-pressed={activeCity === name} onClick={() => setCity(name)}>
                                {name}
                                <span className="font-normal opacity-80">{count}</span>
                            </button>
                        ))}
                    </div>
                )}

                <p className="mt-4 text-sm font-semibold text-muted-foreground" aria-live="polite">
                    {filtered.length} dealer{filtered.length !== 1 ? "s" : ""} found
                </p>

                <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:items-start">
                    <div>
                        {filtered.length === 0 ? (
                            <div className="panel p-6 text-center text-muted-foreground">No dealers found for current filters.</div>
                        ) : (
                            <ul className="divide-y divide-border border-y border-border">
                                {filtered.map((dealer) => {
                                    const mapsUrl =
                                        dealer.google_maps_url ||
                                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dealer.name}, ${dealer.address}`)}`;
                                    return (
                                        <li key={dealer.id}>
                                            <article className="pt-4 pb-2">
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <div>
                                                        <h2 className="display title-md">
                                                            <Link href={`/find-dealer/${dealer.id}`} prefetch={false} className="hover:text-primary">
                                                                {dealer.name}
                                                            </Link>
                                                        </h2>
                                                        <p className="mt-1 text-sm font-semibold text-primary">{dealer.city}, {dealer.province}</p>
                                                    </div>
                                                    <span className="tag">{DEALER_TYPE_LABELS[dealer.dealer_type] ?? dealer.dealer_type}</span>
                                                </div>

                                                <p className="mt-2 flex items-start gap-2 text-[0.9375rem] text-muted-foreground">
                                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                                    <span>{dealer.address}</span>
                                                </p>
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    {dealer.brands?.length ? dealer.brands.map((brand) => BRAND_LABELS[brand] ?? brand).join(", ") : "All brands"}
                                                </p>

                                                <div className="mt-2 grid grid-cols-2 items-center gap-x-3 text-[0.9375rem] sm:flex sm:flex-wrap sm:gap-x-4">
                                                    <a href={`tel:${dealer.phone.replace(/[^+\d]/g, "")}`} className="link inline-flex min-h-11 items-center gap-2">
                                                        <Phone className="h-4 w-4" aria-hidden="true" />
                                                        {dealer.phone}
                                                    </a>
                                                    {dealer.whatsapp && (
                                                        <a
                                                            href={`https://wa.me/${dealer.whatsapp.replace(/[^\d]/g, "")}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="link inline-flex min-h-11 items-center gap-2"
                                                        >
                                                            <WhatsApp className="h-4 w-4" aria-hidden="true" />
                                                            WhatsApp
                                                        </a>
                                                    )}
                                                    <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center gap-2">
                                                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                                        Directions
                                                    </a>
                                                    <Link href={`/find-dealer/${dealer.id}`} prefetch={false} className="link inline-flex min-h-11 items-center gap-1.5">
                                                        View details
                                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                                    </Link>
                                                </div>
                                            </article>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-[8px] border border-border lg:sticky lg:top-24">
                        <div ref={mapFrame} className="h-72 lg:h-[clamp(18rem,calc(100vh-8rem),34rem)]">
                            {!showMap ? <MapLoading /> : hasGoogleMapsKey ? (
                                <DealerGoogleMap mapCenter={mapCenter} dealers={mappableDealers} />
                            ) : (
                                <DealerLeafletMap mapCenter={mapCenter} dealers={mappableDealers} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
