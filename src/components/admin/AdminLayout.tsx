"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ReactNode, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import AdminSidebar from "./AdminSidebar";
import { adminDb } from "@/lib/supabase/adminClient";
import { AdminThemeProvider, useAdminTheme } from "@/hooks/useAdminTheme";
import { useAdminSession, clearAdminSession } from "@/hooks/useAdminSession";
import {
    Menu,
    X,
    Bell,
    Search,
    LayoutDashboard,
    Package,
    Newspaper,
    MessageSquare,
    MoreHorizontal,
    Sun,
    Moon,
    Settings,
    LogOut,
} from "lucide-react";

interface AdminLayoutProps {
    children: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
    hideHeaderMeta?: boolean;
    minimalChrome?: boolean;
    useContentCard?: boolean;
    hideFab?: boolean;
}

const bottomNavItems = [
    { label: "Dashboard", icon: LayoutDashboard, href: "/admin/dashboard" },
    { label: "Products", icon: Package, href: "/admin/products" },
    { label: "Inquiries", icon: MessageSquare, href: "/admin/inquiries" },
    { label: "News", icon: Newspaper, href: "/admin/news" },
];

const quickActions = [
    { label: "Add Product", href: "/admin/products?create=1" },
    { label: "Publish News", href: "/admin/news?create=1" },
    { label: "Review Inquiries", href: "/admin/inquiries" },
    { label: "Site Settings", href: "/admin/settings" },
];

/* ── Search Overlay ─────────────────────────────────────── */
const adminSearchLinks = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Products", href: "/admin/products" },
    { label: "Categories", href: "/admin/categories" },
    { label: "Dealers", href: "/admin/dealers" },
    { label: "Inquiries", href: "/admin/inquiries" },
    { label: "News & Posts", href: "/admin/news" },
    { label: "Analytics", href: "/admin/analytics" },
    { label: "Career Posts", href: "/admin/careers" },
    { label: "Applications", href: "/admin/applications" },
    { label: "Team", href: "/admin/team" },
    { label: "Testimonials", href: "/admin/testimonials" },
    { label: "Site Settings", href: "/admin/settings" },
    { label: "Users", href: "/admin/users" },
];

function SearchOverlay({ onClose }: { onClose: () => void }) {
    const [query, setQuery] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    const [matches, setMatches] = useState<{ label: string; href: string; group: string }[]>([]);
    const term = query.trim();
    useEffect(() => {
        let current = true;
        const timer = setTimeout(async () => {
            if (!term) { setMatches([]); return; }
            const [products, inquiries] = await Promise.all([
                adminDb.from("products").select("id,name").ilike("name", `%${term}%`).limit(5),
                adminDb.from("inquiries").select("id,full_name").ilike("full_name", `%${term}%`).limit(5),
            ]);
            if (current) setMatches([
                ...(products.data ?? []).map(row => ({ label: row.name, group: "Products", href: `/admin/products?search=${encodeURIComponent(row.name)}` })),
                ...(inquiries.data ?? []).map(row => ({ label: row.full_name, group: "Inquiries", href: `/admin/inquiries?inquiryId=${row.id}` })),
            ]);
        }, 200);
        return () => { current = false; clearTimeout(timer); };
    }, [term]);
    const results = [
        ...adminSearchLinks.map(link => ({ ...link, group: "Pages" })),
        ...quickActions.map(link => ({ ...link, group: "Actions" })),
        ...(term ? matches : []),
    ].filter(link => link.label.toLowerCase().includes(term.toLowerCase()));

    const safeIndex = results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

    function navigate(href: string) {
        onClose();
        if (href.split("?")[0] === window.location.pathname && href.includes("?")) {
            window.location.href = href;
        } else {
            router.push(href);
        }
    }

    return (
        <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
            <DialogContent className="max-w-[560px] gap-0 p-0 overflow-hidden rounded-xl shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-4px_rgba(0,0,0,0.1)]">
                <DialogTitle className="sr-only">Search admin workspace</DialogTitle>
                    {/* Input */}
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                        <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        <input
                            ref={inputRef}
                            type="text"
                            aria-label="Search workspace" placeholder="Search anything…"
                            value={query}
                            onChange={(e) => { setQuery(e.target.value); setActiveIndex(0); }}
                            onKeyDown={(e) => {
                                if (e.key === "ArrowDown" && results.length > 0) {
                                    e.preventDefault();
                                    setActiveIndex((prev) => (prev + 1) % results.length);
                                } else if (e.key === "ArrowUp" && results.length > 0) {
                                    e.preventDefault();
                                    setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
                                } else if (e.key === "Enter" && results[safeIndex]) {
                                    e.preventDefault();
                                    navigate(results[safeIndex].href);
                                }
                            }}
                            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none focus:shadow-none"
                        />
                        <kbd className="text-[11px] px-1.5 py-0.5 rounded bg-card border border-border font-mono text-muted-foreground">
                            ESC
                        </kbd>
                    </div>
                    {/* Results */}
                    <div className="max-h-72 overflow-y-auto py-2">
                        {results.length === 0 ? (
                            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                                No matches found
                            </p>
                        ) : (
                            results.map((item, index) => (
                                <div key={item.group + item.href + item.label}>
                                    {results[index - 1]?.group !== item.group && <p className="admin-overline px-4 py-2 text-muted-foreground">{item.group}</p>}
                                <button
                                    type="button"
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onClick={() => navigate(item.href)}
                                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left ${
                                        index === safeIndex
                                            ? "bg-accent text-accent-foreground"
                                            : "text-foreground hover:bg-muted"
                                    }`}
                                >
                                    <span className="w-5 h-5 rounded bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground">
                                        {item.label[0]}
                                    </span>
                                    {item.label}
                                </button></div>
                            ))
                        )}
                    </div>
                    <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/40 text-[11px] font-mono text-muted-foreground">
                        <span>↑↓ Navigate</span>
                        <span>↵ Open</span>
                        <span>ESC Close</span>
                    </div>
            </DialogContent>
        </Dialog>
    );
}

/* ── Inner layout (uses context) ────────────────────────── */
function AdminLayoutInner({
    children,
    title,
    subtitle,
    actions,
    hideHeaderMeta = false,
    useContentCard = true,
    hideFab = false,
}: AdminLayoutProps) {
    const router = useRouter();
    const pathname = usePathname();
    const { isDark, toggleTheme } = useAdminTheme();
    useAdminSession(); // enforce 1-hour session expiry
    const [loading, setLoading] = useState(true);
    const [quickOpen, setQuickOpen] = useState(false);
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [notifications, setNotifications] = useState<{ id: string; full_name: string; created_at: string }[]>([]);
    const [bellOpen, setBellOpen] = useState(false);
    const [avatarOpen, setAvatarOpen] = useState(false);
    const bellRef = useRef<HTMLDivElement>(null);
    const avatarRef = useRef<HTMLDivElement>(null);

    const sectionLabel = pathname?.split("/").filter(Boolean).slice(1).join(" / ") || "dashboard";

    useEffect(() => {
        let active = true;
        const loadNotifications = async () => {
            try {
                const since = localStorage.getItem("admin-notifications-read") || new Date(0).toISOString();
                const res = await fetch("/api/admin/inquiries?status=new", { credentials: "same-origin" });
                if (!res.ok || !active) return;
                const payload = await res.json().catch(() => ({}));
                const list = ((payload.inquiries as { id: string; full_name: string; created_at: string }[]) || [])
                    .filter((item) => item.created_at > since)
                    .slice(0, 5);
                if (active) setNotifications(list);
            } catch {
                // ignore background notification errors
            }
        };

        const checkAuth = async () => {
            const { data: { session } } = await adminDb.auth.getSession();
            if (!session) { router.push("/admin/login"); return; }
            setLoading(false);
            void loadNotifications();
        };
        void checkAuth();
        const interval = setInterval(() => void loadNotifications(), 60_000);
        const { data: { subscription } } = adminDb.auth.onAuthStateChange((_event, session) => {
            if (!session) router.push("/admin/login");
        });
        return () => {
            active = false;
            clearInterval(interval);
            subscription.unsubscribe();
        };
    }, [router]);

    // Close dropdowns on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
            if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) setAvatarOpen(false);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // Close dropdowns on route change
    useEffect(() => {
        setMobileNavOpen(false);
        setBellOpen(false);
        setAvatarOpen(false);
    }, [pathname]);

    // Global ⌘K / Ctrl+K shortcut
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                setSearchOpen(true);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    useEffect(() => {
        if (!mobileNavOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileNavOpen(false); };
        window.addEventListener("keydown", onKey);
        return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
    }, [mobileNavOpen]);

    const isBottomNavActive = (href: string) => {
        if (href === "/admin/dashboard") return pathname === "/admin/dashboard" || pathname === "/admin";
        return pathname.startsWith(href);
    };

    if (loading) {
        return (
            <div className="admin-dark min-h-screen bg-background p-6 md:p-8">
                <div className="mx-auto max-w-[1280px] space-y-6">
                    <div className="h-10 w-64 rounded-xl admin-skeleton" />
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="h-[148px] rounded-xl admin-skeleton" />
                        ))}
                    </div>
                    <div className="h-64 rounded-xl admin-skeleton" />
                </div>
            </div>
        );
    }

    return (
        <div className="admin-dark min-h-screen bg-background text-foreground overflow-x-hidden">
            {/* Search overlay */}
            {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}

            {/* Desktop sidebar */}
            <AdminSidebar className="hidden md:flex fixed" />

            {/* Mobile sidebar drawer */}
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                <SheetContent side="left" className="p-0 w-[280px] max-w-[85vw]">
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <AdminSidebar className="h-full w-full" onNavigate={() => setMobileNavOpen(false)} />
                </SheetContent>
            </Sheet>
            {!hideFab && !actions && (
                <button
                    aria-label="Open quick actions"
                    onClick={() => setQuickOpen(true)}
                    className="md:hidden fixed bottom-20 right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg text-2xl"
                >
                    +
                </button>
            )}
            <Sheet open={quickOpen} onOpenChange={setQuickOpen}>
                <SheetContent side="bottom" className="grid gap-2">
                    <SheetTitle>Quick actions</SheetTitle>
                    {quickActions.map(action => <a key={action.href} className="rounded-md border px-4 py-3" href={action.href} onClick={() => setQuickOpen(false)}>{action.label}</a>)}
                </SheetContent>
            </Sheet>

            <div className="relative md:ml-[72px] lg:ml-[264px] transition-all duration-300 min-h-screen pb-[68px] md:pb-0">
                {/* Top Header */}
                <header className="sticky top-0 z-30 bg-card/85 backdrop-blur-md border-b border-border">
                    <div className="flex items-center justify-between px-4 md:px-6 lg:px-8 h-16 gap-3">
                        {/* Left: hamburger + mobile logo + search trigger */}
                        <div className="flex items-center gap-2 min-w-0">
                            <button
                                type="button"
                                aria-label="Open navigation"
                                onClick={() => setMobileNavOpen((prev) => !prev)}
                                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex-shrink-0"
                            >
                                {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                            </button>

                            {/* Mobile logo - logo only, theme-aware */}
                            <Link href="/admin/dashboard" className="md:hidden flex items-center flex-shrink-0" prefetch={false}>
                                <div className="relative h-7 w-24 sm:w-28">
                                    <Image
                                        src={isDark ? "/images/al-nasir-logo-white.webp" : "/images/al-nasir-logo.webp"}
                                        alt="Al Nasir Motors"
                                        fill
                                        className="object-contain object-left"
                                        priority
                                    />
                                </div>
                            </Link>

                            {/* Search trigger - desktop full bar, mobile icon */}
                            <button
                                onClick={() => setSearchOpen(true)}
                                className="hidden sm:flex items-center gap-2.5 bg-muted border border-transparent px-3.5 h-10 w-64 lg:w-[360px] focus:w-[480px] rounded-xl text-sm text-muted-foreground hover:bg-muted/80 transition-all duration-200"
                            >
                                <Search className="w-4 h-4 flex-shrink-0" />
                                <span className="text-[13px]">Search anything…</span>
                                <kbd className="ml-auto text-[11px] px-1.5 py-0.5 rounded bg-card border border-border font-mono">⌘ K</kbd>
                            </button>
                        </div>

                        {/* Right: theme toggle + bell + avatar */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                            {/* Mobile search icon */}
                            <button
                                onClick={() => setSearchOpen(true)}
                                className="sm:hidden w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                aria-label="Search"
                            >
                                <Search className="w-[18px] h-[18px]" />
                            </button>

                            {/* Theme toggle */}
                            <button
                                onClick={toggleTheme}
                                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                                className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                                {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
                            </button>

                            {/* Bell with dropdown */}
                            <div ref={bellRef} className="relative">
                                <button
                                    onClick={() => { setBellOpen(o => !o); setAvatarOpen(false); }}
                                    className="relative w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                    aria-label="Notifications"
                                >
                                    <Bell className="w-[18px] h-[18px]" />
                                    {notifications.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />}
                                </button>
                                {bellOpen && (
                                    <div className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
                                        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                                            <span className="text-sm font-semibold text-foreground">Notifications</span>
                                            <button onClick={() => { localStorage.setItem("admin-notifications-read", new Date().toISOString()); setNotifications([]); }} className="text-[11px] text-primary hover:underline font-medium">Clear all</button>
                                        </div>
                                        <div className="divide-y divide-border">
                                            {notifications.length === 0 && <p className="p-4 text-sm text-muted-foreground">No new notifications</p>}
                                            {notifications.map(item => <Link key={item.id} className="block px-4 py-3 hover:bg-muted" href={`/admin/inquiries?inquiryId=${item.id}`}>
                                                <p className="text-sm">Inquiry from {item.full_name}</p>
                                                <time className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleDateString()}</time>
                                            </Link>)}
                                        </div>
                                        <div className="px-4 py-2.5 border-t border-border">
                                            <Link href="/admin/inquiries" onClick={() => setBellOpen(false)} className="text-[12px] text-primary hover:underline font-medium" prefetch={false}>
                                                View all inquiries →
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Avatar with dropdown */}
                            <div ref={avatarRef} className="relative flex items-center gap-2 pl-2 border-l border-border">
                                <button
                                    onClick={() => { setAvatarOpen(o => !o); setBellOpen(false); }}
                                    className="flex items-center gap-2 rounded-lg hover:bg-muted px-1.5 py-1 transition-colors"
                                    aria-label="User menu"
                                >
                                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                                        AM
                                    </div>
                                    <span className="hidden md:inline text-sm font-medium text-foreground">Admin</span>
                                </button>
                                {avatarOpen && (
                                    <div className="absolute right-0 top-11 z-50 w-52 rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
                                        <div className="px-4 py-3 border-b border-border">
                                            <p className="text-sm font-semibold text-foreground">Admin</p>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">Al Nasir Motors</p>
                                        </div>
                                        <div className="py-1">
                                            <Link href="/admin/settings" onClick={() => setAvatarOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground transition-colors" prefetch={false}>
                                                <Settings className="w-4 h-4" /> Settings
                                            </Link>
                                            <button
                                                onClick={async () => {
                                                    setAvatarOpen(false);
                                                    clearAdminSession();
                                                    await adminDb.auth.signOut();
                                                    router.push("/admin/login");
                                                }}
                                                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] text-rose-400 hover:bg-rose-500/10 transition-colors"
                                            >
                                                <LogOut className="w-4 h-4" /> Sign out
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </header>

                <div className="mx-auto flex w-full max-w-[1280px] flex-col">
                    {/* Page Header */}
                    <div className="px-4 md:px-6 lg:px-8 pt-5 md:pt-6 pb-1">
                        {!hideHeaderMeta && (
                            <p className="text-[11px] uppercase tracking-[0.2em] text-primary font-semibold mb-1">
                                {sectionLabel === "dashboard" ? "Overview" : sectionLabel.replace(/\//g, " · ").toUpperCase()}
                            </p>
                        )}
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                            <div>
                                <h1 className="font-display text-2xl md:text-[40px] font-bold text-foreground leading-tight tracking-tight">
                                    {title}
                                </h1>
                                {subtitle && (
                                    <div className="text-sm text-muted-foreground mt-1 min-h-[20px] max-w-2xl">{subtitle}</div>
                                )}
                            </div>
                            {actions && <div className="flex items-center gap-3 flex-wrap">{actions}</div>}
                        </div>
                    </div>

                    {/* Main Content */}
                    <main className="px-4 md:px-6 lg:px-8 pb-24 md:pb-8 pt-4">
                        {useContentCard ? (
                            <div className="rounded-xl border border-border bg-card p-3 sm:p-4 md:p-5">
                                {children}
                            </div>
                        ) : children}
                    </main>

                    {/* Footer */}
                    <footer className="px-4 md:px-6 lg:px-8 pb-6 mt-auto">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-4 border-t border-border text-[11px] text-muted-foreground">
                            <p>© 2027 Al Nasir Motors. All rights reserved.</p>

                        </div>
                    </footer>
                </div>
            </div>

            {/* Mobile Bottom Nav */}
            <nav className="admin-bottom-nav md:hidden">
                {bottomNavItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={isBottomNavActive(item.href) ? "active" : ""}
                        prefetch={false}
                    >
                        <item.icon className="w-5 h-5" />
                        <span>{item.label}</span>
                    </Link>
                ))}
                <button
                    onClick={() => setMobileNavOpen(true)}
                >
                    <MoreHorizontal className="w-5 h-5" />
                    <span>More</span>
                </button>
            </nav>
        </div>
    );
}

/* ── Public export: wraps inner layout in the Provider ── */
const AdminLayout = (props: AdminLayoutProps) => (
    <AdminThemeProvider>
        <AdminLayoutInner {...props} />
    </AdminThemeProvider>
);

export default AdminLayout;
