"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    Package,
    FolderTree,
    MessageSquare,
    Newspaper,
    Briefcase,
    MapPin,
    Settings,
    LogOut,
    FileText,
    X,
    MessageCircle,
    Users,
    UserCog,
    BarChart3,
    Sun,
    Moon,
    FileEdit,
    Images,
} from "lucide-react";
import { adminDb } from "@/lib/supabase/adminClient";
import { cn } from "@/lib/utils";
import { useAdminTheme } from "@/hooks/useAdminTheme";
import { clearAdminSession } from "@/hooks/useAdminSession";
import { Switch } from "@/components/ui/switch";

interface AdminSidebarProps {
    className?: string;
    onNavigate?: () => void;
    onRequestClose?: () => void;
}

const menuGroups = [
    {
        label: "Admin",
        items: [
            { label: "Dashboard", icon: LayoutDashboard, href: "/admin/dashboard" },
            { label: "Products", icon: Package, href: "/admin/products" },
            { label: "Categories", icon: FolderTree, href: "/admin/categories" },
            { label: "Dealers", icon: MapPin, href: "/admin/dealers" },
            { label: "Inquiries", icon: MessageSquare, href: "/admin/inquiries" },
            { label: "News & Posts", icon: Newspaper, href: "/admin/news" },
            { label: "Page Content", icon: FileEdit, href: "/admin/content" },
            { label: "Media", icon: Images, href: "/admin/media" },
        ],
    },
    {
        label: "Analytics",
        items: [
            { label: "Analytics", icon: BarChart3, href: "/admin/analytics" },
        ],
    },
    {
        label: "People",
        items: [
            { label: "Career Posts", icon: Briefcase, href: "/admin/careers" },
            { label: "Applications", icon: FileText, href: "/admin/applications" },
            { label: "Team", icon: Users, href: "/admin/team" },
            { label: "Testimonials", icon: MessageCircle, href: "/admin/testimonials" },
        ],
    },
    {
        label: "Settings",
        items: [
            { label: "Site Settings", icon: Settings, href: "/admin/settings" },
            { label: "Users", icon: UserCog, href: "/admin/users" },
        ],
    },
];

const AdminSidebar = ({ className, onNavigate, onRequestClose }: AdminSidebarProps) => {
    const pathname = usePathname();
    const router = useRouter();
    const { isDark, toggleTheme } = useAdminTheme();

    const isActive = (href: string) => {
        if (href === "/admin/dashboard") return pathname === "/admin/dashboard" || pathname === "/admin";
        return pathname === href || pathname.startsWith(`${href}/`);
    };

    const handleLogout = async () => {
        clearAdminSession();
        await adminDb.auth.signOut();
        router.push("/admin/login");
    };

    return (
        <aside className={cn(
            "inset-y-0 left-0 z-50 w-[264px] flex flex-col bg-card text-foreground border-r border-border admin-sidebar",
            className
        )}>
            {/* Brand */}
            <div className="relative px-5 py-4 border-b border-border">
                {onRequestClose && (
                    <button
                        type="button"
                        aria-label="Close sidebar"
                        onClick={onRequestClose}
                        className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors lg:hidden"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
                <div className="flex items-center gap-3 pr-8 lg:pr-0">
                    {/* Theme-aware logo - white version on dark bg, dark version on light bg */}
                    <div className="relative w-36 h-10 flex-shrink-0">
                        <Image
                            src={isDark ? "/images/al-nasir-logo-white.webp" : "/images/al-nasir-logo.webp"}
                            alt="Al Nasir Motors"
                            fill
                            className="object-contain object-left"
                            priority
                        />
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav className="relative flex-1 py-4 overflow-y-auto overflow-x-hidden scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {menuGroups.map((group) => (
                    <div key={group.label} className="mb-4">
                        <p className="px-5 mb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">{group.label}</p>
                        <ul className="space-y-0.5 px-3">
                            {group.items.map((item) => {
                                const active = isActive(item.href);
                                return (
                                    <li key={item.href + item.label}>
                                        <Link title={item.label} aria-current={active ? "page" : undefined} href={item.href}
                                            onClick={onNavigate}
                                            className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 ${active
                                                ? "bg-primary/10 text-primary"
                                                : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                                }`}
                                            prefetch={false}>
                                            {active && (
                                                <span className="absolute right-0 inset-y-0 w-[3px] rounded-l-full bg-primary" />
                                            )}
                                            <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
                                            <span className="truncate text-[13px] font-medium">{item.label}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            {/* Bottom actions: theme toggle + sign out */}
            <div className="relative border-t border-border p-3 space-y-1">
                {/* Dark mode toggle */}
                <div className="flex items-center justify-between px-3 py-2.5 w-full rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                    <label
                        htmlFor="sidebar-dark-mode"
                        className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                    >
                        {isDark ? (
                            <Moon className="w-[18px] h-[18px] flex-shrink-0" />
                        ) : (
                            <Sun className="w-[18px] h-[18px] flex-shrink-0" />
                        )}
                        <span className="truncate text-[13px]">Dark Mode</span>
                    </label>
                    <Switch
                        id="sidebar-dark-mode"
                        checked={isDark}
                        onCheckedChange={toggleTheme}
                        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                        className="md:hidden lg:inline-flex"
                    />
                </div>

                {/* Sign out */}
                <button
                    aria-label="Sign out" onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                    <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
                    <span className="truncate text-[13px]">Sign out</span>
                </button>
            </div>
        </aside>
    );
};

export default AdminSidebar;
