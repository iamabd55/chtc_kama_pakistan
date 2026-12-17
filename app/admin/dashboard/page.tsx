"use client";

import { revalidateSitePages } from "@/lib/revalidate-site";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import AdminLayout from "@/components/admin/AdminLayout";
import StatsCard from "@/components/admin/StatsCard";
import StatusBadge from "@/components/admin/StatusBadge";
import AvatarLabel from "@/components/admin/AvatarLabel";
import { adminDb } from "@/lib/supabase/adminClient";
import {
    Package,
    MessageSquare,
    Newspaper,
    MapPin,
    Briefcase,
    FileText,
    FolderTree,
    TrendingUp,
    Megaphone,
    Save,
    Plus,
    Download,
    Settings,
    RefreshCw,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import type { Inquiry } from "@/lib/supabase/types";

const InquiryTrend = dynamic(() => import("@/components/admin/InquiryTrend"), {
    ssr: false,
    loading: () => <div className="h-[340px] rounded-xl admin-skeleton" />,
});

const CACHE_KEY = "admin-dashboard-cache-v1";
const CACHE_TTL_MS = 5 * 60 * 1000;

interface DashboardStats {
    products: number;
    inquiries: number;
    inquiriesToday: number;
    news: number;
    dealers: number;
    careers: number;
    applications: number;
    categories: number;
}

interface DashboardCache {
    ts: number;
    stats: DashboardStats;
    inquiries: Inquiry[];
    inquiriesAvailable: boolean;
    bannerEnabled: boolean;
    bannerMessage: string;
}

function readDashboardCache(): DashboardCache | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = sessionStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as DashboardCache;
        if (!parsed || Date.now() - parsed.ts > CACHE_TTL_MS) return null;
        return parsed;
    } catch {
        return null;
    }
}

const AdminDashboard = () => {
    const [stats, setStats] = useState<DashboardStats>({
        products: 0,
        inquiries: 0,
        inquiriesToday: 0,
        news: 0,
        dealers: 0,
        careers: 0,
        applications: 0,
        categories: 0,
    });
    const [inquiriesAvailable, setInquiriesAvailable] = useState(true);
    const [inquiries, setInquiries] = useState<Inquiry[]>([]);
    const [kpiError, setKpiError] = useState(false);
    const [inquiriesError, setInquiriesError] = useState(false);
    const [loading, setLoading] = useState(true);

    // Announcement banner quick-edit state
    const [bannerEnabled, setBannerEnabled] = useState(false);
    const [bannerMessage, setBannerMessage] = useState("");
    const [bannerSaving, setBannerSaving] = useState(false);

    const fetchDashboard = useCallback(async () => {
        setKpiError(false);
        setInquiriesError(false);

        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        try {
            const [
                products,
                news,
                dealers,
                careers,
                applications,
                categories,
                siteSettings,
                inquiriesResponse,
            ] = await Promise.all([
                adminDb.from("products").select("*", { count: "exact", head: true }),
                adminDb.from("news_posts").select("*", { count: "exact", head: true }),
                adminDb.from("dealers").select("*", { count: "exact", head: true }).eq("is_active", true),
                adminDb.from("career_posts").select("*", { count: "exact", head: true }),
                adminDb.from("job_applications").select("*", { count: "exact", head: true }),
                adminDb.from("categories").select("*", { count: "exact", head: true }),
                adminDb
                    .from("site_settings")
                    .select("announcement_banner_enabled, announcement_banner_message")
                    .eq("id", 1)
                    .single(),
                fetch("/api/admin/inquiries", { credentials: "same-origin" }),
            ]);

            const hasKpiFailure = [products, news, dealers, careers, applications, categories].some(
                (r) => Boolean(r.error)
            );
            setKpiError(hasKpiFailure);

            const inquiriesPayload = await inquiriesResponse.json().catch(() => ({}));
            const inquiriesOk = inquiriesResponse.ok;
            const inquiriesList = inquiriesOk
                ? ((inquiriesPayload.inquiries as Inquiry[]) || [])
                : [];
            const inquiriesToday = inquiriesList.filter(
                (inquiry) => new Date(inquiry.created_at) >= startOfToday
            ).length;

            setInquiriesAvailable(inquiriesOk);
            setInquiriesError(!inquiriesOk);

            const nextStats: DashboardStats = {
                products: products.count ?? 0,
                inquiries: inquiriesList.length,
                inquiriesToday,
                news: news.count ?? 0,
                dealers: dealers.count ?? 0,
                careers: careers.count ?? 0,
                applications: applications.count ?? 0,
                categories: categories.count ?? 0,
            };

            setStats(nextStats);
            setInquiries(inquiriesList);

            const nextBannerEnabled = siteSettings.data?.announcement_banner_enabled ?? false;
            const nextBannerMessage = siteSettings.data?.announcement_banner_message ?? "";
            if (siteSettings.data) {
                setBannerEnabled(nextBannerEnabled);
                setBannerMessage(nextBannerMessage);
            }

            if (!hasKpiFailure && inquiriesOk) {
                try {
                    const cachePayload: DashboardCache = {
                        ts: Date.now(),
                        stats: nextStats,
                        inquiries: inquiriesList,
                        inquiriesAvailable: true,
                        bannerEnabled: nextBannerEnabled,
                        bannerMessage: nextBannerMessage,
                    };
                    sessionStorage.setItem(CACHE_KEY, JSON.stringify(cachePayload));
                } catch {
                    // ignore storage quota errors
                }
            }
        } catch {
            setKpiError(true);
            setInquiriesError(true);
            setInquiriesAvailable(false);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const cached = readDashboardCache();
        if (cached) {
            setStats(cached.stats);
            setInquiries(cached.inquiries);
            setInquiriesAvailable(cached.inquiriesAvailable);
            setBannerEnabled(cached.bannerEnabled);
            setBannerMessage(cached.bannerMessage);
            setLoading(false);
        }
        void fetchDashboard();
    }, [fetchDashboard]);

    const handleSaveBanner = async () => {
        if (bannerEnabled && !bannerMessage.trim()) {
            toast({
                title: "Message required",
                description: "Enter a banner message before enabling it.",
                variant: "destructive",
            });
            return;
        }
        setBannerSaving(true);
        const { error } = await adminDb
            .from("site_settings")
            .update({
                announcement_banner_enabled: bannerEnabled,
                announcement_banner_message: bannerMessage || null,
                updated_at: new Date().toISOString(),
            })
            .eq("id", 1);
        if (error) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } else {
            await revalidateSitePages();
            toast({ title: "Banner updated", description: bannerEnabled ? "Banner is now live." : "Banner is now hidden." });
        }
        setBannerSaving(false);
    };

    const metrics = [
        { title: "Total Products", value: stats.products, icon: Package, href: "/admin/products", color: "blue" },
        { title: "Inquiries Today", value: stats.inquiriesToday, icon: MessageSquare, href: "/admin/inquiries", color: "gold" },
        { title: "News Posts", value: stats.news, icon: Newspaper, href: "/admin/news", color: "green" },
        { title: "Active Dealers", value: stats.dealers, icon: MapPin, href: "/admin/dealers", color: "green" },
        { title: "Categories", value: stats.categories, icon: FolderTree, href: "/admin/categories", color: "blue" },
        { title: "Career Posts", value: stats.careers, icon: Briefcase, href: "/admin/careers", color: "gold" },
        { title: "Job Applications", value: stats.applications, icon: FileText, href: "/admin/applications", color: "green" },
        { title: "Total Inquiries", value: stats.inquiries, icon: TrendingUp, href: "/admin/inquiries", color: "gold" },
    ] as const;

    const recentInquiries = Array.from(new Map(inquiries.map((row) => [row.id, row])).values()).slice(0, 5);
    const unanswered = inquiries.filter((row) => row.status === "new").length;

    const exportReport = () => {
        const csv = ["Metric,Count", ...metrics.map((metric) => `${metric.title},${metric.value}`)].join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "al-nasir-operations-report.csv";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const subtitleNode = loading ? (
        <span className="inline-block h-4 w-56 rounded admin-skeleton align-middle" />
    ) : !inquiriesAvailable ? (
        "Inquiry activity is currently unavailable."
    ) : (
        `${stats.inquiriesToday} new ${stats.inquiriesToday === 1 ? "inquiry" : "inquiries"} today, ${stats.inquiries} in total`
    );

    return (
        <AdminLayout
            title="Welcome back, Admin."
            useContentCard={false}
            subtitle={subtitleNode}
            actions={
                <>
                    <button
                        disabled={loading || kpiError || !inquiriesAvailable}
                        onClick={exportReport}
                        className="admin-action"
                    >
                        <Download size={16} /> Export Report
                    </button>
                    <Link className="admin-action admin-primary" href="/admin/products?create=1">
                        <Plus size={16} /> Add Product
                    </Link>
                </>
            }
        >
            <div className="space-y-6">
                {kpiError && !loading ? (
                    <div className="rounded-xl border border-border bg-card p-6 flex items-center justify-between gap-4">
                        <p className="text-sm text-muted-foreground">Unable to load dashboard metrics.</p>
                        <button
                            type="button"
                            onClick={() => void fetchDashboard()}
                            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-muted transition-colors"
                        >
                            <RefreshCw className="w-4 h-4" /> Try again
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                        {loading
                            ? Array.from({ length: 8 }).map((_, i) => (
                                  <div key={i} className="h-[148px] rounded-xl admin-skeleton" />
                              ))
                            : metrics.map((metric) => <StatsCard key={metric.title} {...metric} />)}
                    </div>
                )}

                {/* Quick Actions */}
                <section className="rounded-xl border border-border bg-card p-5 md:p-6">
                    <p className="admin-overline text-muted-foreground mb-4">Quick Actions</p>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {[
                            { label: "Add Product", href: "/admin/products?create=1", icon: Package, color: "bg-indigo-100 text-indigo-600" },
                            { label: "Publish News", href: "/admin/news?create=1", icon: Newspaper, color: "bg-green-100 text-green-600" },
                            { label: "Review Inquiries", href: "/admin/inquiries", icon: MessageSquare, color: "bg-amber-100 text-amber-600" },
                            { label: "Update Site Settings", href: "/admin/settings", icon: Settings, color: "bg-indigo-100 text-indigo-600" },
                        ].map((action) => (
                            <Link
                                key={action.label}
                                href={action.href}
                                className="admin-quick-tile"
                                prefetch={false}
                            >
                                <span className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${action.color}`}>
                                    <action.icon className="w-4 h-4" />
                                </span>
                                <span className="text-sm font-medium text-foreground truncate">
                                    {action.label}
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* Chart + Insight Row */}
                <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                    {loading ? (
                        <div className="h-[340px] rounded-xl admin-skeleton" />
                    ) : inquiriesError ? (
                        <div className="rounded-xl border border-border bg-card p-6 flex flex-col items-center justify-center gap-3 min-h-[300px]">
                            <p className="text-sm text-muted-foreground">Unable to load inquiry trend.</p>
                            <button
                                type="button"
                                onClick={() => void fetchDashboard()}
                                className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-muted transition-colors"
                            >
                                <RefreshCw className="w-4 h-4" /> Try again
                            </button>
                        </div>
                    ) : (
                        <InquiryTrend dates={inquiries.map((row) => row.created_at)} />
                    )}

                    {loading ? (
                        <div className="h-[340px] rounded-xl admin-skeleton order-first lg:order-last" />
                    ) : (
                        <aside className="admin-insight order-first lg:order-last">
                            <span className="admin-overline">New insights</span>
                            <h2 className="text-2xl font-bold">
                                {!inquiriesAvailable
                                    ? "Inquiry activity unavailable"
                                    : unanswered
                                    ? `${unanswered} inquiries awaiting a reply`
                                    : "Your inbox is up to date"}
                            </h2>
                            <p className="text-sm opacity-85">
                                Review customer requests and follow up with your sales team.
                            </p>
                            <Link href="/admin/inquiries">Review inquiries →</Link>
                        </aside>
                    )}
                </div>

                {/* Bottom row: Recent Inquiries + Announcement */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
                    {/* Recent Inquiries */}
                    <div className="bg-card rounded-xl border border-border overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                            <h2 className="font-display text-[20px] font-bold text-foreground">Recent Inquiries</h2>
                            <Link className="text-[13px] font-medium text-primary hover:underline" href="/admin/inquiries">
                                View all →
                            </Link>
                        </div>
                        <div className="divide-y divide-border">
                            {loading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <div key={i} className="px-6 py-4 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full admin-skeleton" />
                                            <div className="space-y-2">
                                                <div className="h-3.5 w-32 rounded admin-skeleton" />
                                                <div className="h-3 w-44 rounded admin-skeleton" />
                                            </div>
                                        </div>
                                        <div className="h-6 w-20 rounded-full admin-skeleton" />
                                    </div>
                                ))
                            ) : inquiriesError ? (
                                <div className="py-10 px-6 flex flex-col items-center justify-center gap-3 text-center">
                                    <p className="text-sm text-muted-foreground">Could not load recent inquiries.</p>
                                    <button
                                        type="button"
                                        onClick={() => void fetchDashboard()}
                                        className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-muted transition-colors"
                                    >
                                        <RefreshCw className="w-4 h-4" /> Try again
                                    </button>
                                </div>
                            ) : recentInquiries.length === 0 ? (
                                <div className="py-10 text-center text-sm text-muted-foreground">No inquiries yet</div>
                            ) : (
                                recentInquiries.map((inq) => (
                                    <Link
                                        key={inq.id}
                                        href={`/admin/inquiries?inquiryId=${inq.id}`}
                                        className="px-6 py-4 flex items-center justify-between hover:bg-muted transition-colors"
                                        prefetch={false}
                                    >
                                        <AvatarLabel
                                            name={inq.full_name}
                                            subtitle={`${inq.city}, ${inq.inquiry_type}`}
                                        />
                                        <div className="flex flex-col sm:flex-row sm:items-center items-end gap-1 sm:gap-3 flex-shrink-0 ml-2">
                                            <StatusBadge status={inq.status} />
                                            <span className="text-xs text-muted-foreground font-mono">
                                                {new Date(inq.created_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Announcement Banner */}
                    <div className="rounded-xl border border-border bg-card p-6 self-start">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-display text-[18px] font-bold text-foreground flex items-center gap-2">
                                <Megaphone className="w-5 h-5 text-muted-foreground" />
                                Announcement
                            </h3>
                            <div className="flex items-center gap-2">
                                <Switch
                                    checked={bannerEnabled}
                                    onCheckedChange={setBannerEnabled}
                                    id="dashboard-banner-toggle"
                                />
                                <label
                                    htmlFor="dashboard-banner-toggle"
                                    className={`text-xs font-medium cursor-pointer ${bannerEnabled ? "text-primary" : "text-muted-foreground"}`}
                                >
                                    {bannerEnabled ? "On" : "Off"}
                                </label>
                            </div>
                        </div>
                        <p className="text-[13px] text-muted-foreground mb-3">
                            Show a site-wide notice bar at the top of the public website.
                        </p>
                        {bannerEnabled && (
                            <textarea
                                aria-label="Announcement message"
                                className="w-full rounded-md border border-border bg-card px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground resize-none min-h-[76px]"
                                placeholder="e.g. Eid holiday closure, reopening Monday."
                                value={bannerMessage}
                                onChange={(e) => setBannerMessage(e.target.value)}
                            />
                        )}
                        <button
                            onClick={handleSaveBanner}
                            disabled={bannerSaving}
                            className="admin-action mt-3 w-full"
                        >
                            <Save className="w-4 h-4" />
                            {bannerSaving ? "Saving..." : "Save"}
                        </button>
                        <p className="text-[11px] text-muted-foreground mt-3 text-center">
                            Full settings:{" "}
                            <Link href="/admin/settings" className="underline hover:text-foreground">
                                Site Settings
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
};

export default AdminDashboard;
