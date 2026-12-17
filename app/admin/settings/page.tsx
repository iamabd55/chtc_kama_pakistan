"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { adminDb } from "@/lib/supabase/adminClient";
import { Save } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { revalidateSitePages } from "@/lib/revalidate-site";
import HeroSlidesManager from "@/components/admin/HeroSlidesManager";
import type { HeroSlide } from "@/components/admin/HeroSlidesManager";
import type { SiteSettings } from "@/lib/supabase/types";

const ease = [0.25, 0.4, 0, 1] as const;

const AdminSettings = () => {
    const [settings, setSettings] = useState<Partial<SiteSettings>>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);

    useEffect(() => {
        const fetchSettings = async () => {
            const { data } = await adminDb
                .from("site_settings")
                .select("*")
                .eq("id", 1)
                .single();
            if (data) {
                const typed = data as SiteSettings;
                setSettings(typed);
                setHeroSlides(
                    (typed.hero_slides ?? []).map((s) => ({
                        imageUrl: s.imageUrl || "",
                        title: s.title || "",
                        subtitle: s.subtitle || "",
                        ctaText: s.ctaText || "",
                        ctaLink: s.ctaLink || "",
                    }))
                );
            }
            setLoading(false);
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        const payload = {
            whatsapp_number: settings.whatsapp_number || "",
            sales_email: settings.sales_email || "",
            support_email: settings.support_email || null,
            office_phone: settings.office_phone || null,
            office_address: settings.office_address || null,
            google_maps_embed: settings.google_maps_embed || null,
            social_links: settings.social_links || {},
            hero_slides: heroSlides.filter((s) => s.imageUrl),
            announcement_banner_enabled: settings.announcement_banner_enabled ?? false,
            announcement_banner_message: settings.announcement_banner_message || null,
            company_tagline: settings.company_tagline || null,
            footer_text: settings.footer_text || null,
            updated_at: new Date().toISOString(),
        };

        if (payload.announcement_banner_enabled && !payload.announcement_banner_message?.trim()) {
            toast({
                title: "Announcement message required",
                description: "Please enter a banner message before turning it on.",
                variant: "destructive",
            });
            setSaving(false);
            return;
        }

        const { error } = await adminDb
            .from("site_settings")
            .upsert({ id: 1, ...payload });
        if (error)
            toast({ title: "Error", description: error.message, variant: "destructive" });
        else {
            await revalidateSitePages();
            toast({ title: "Settings saved" });
        }
        setSaving(false);
    };

    if (loading) {
        return (
            <AdminLayout
                title="Site Settings"
                subtitle="Manage global configuration"
            >
                <div className="max-w-2xl space-y-8">
                    {/* Contact Information skeleton */}
                    <div className="bg-card rounded-xl border border-border p-6">
                        <Skeleton className="h-6 w-44 mb-4" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i}>
                                    <Skeleton className="h-4 w-28 mb-1" />
                                    <Skeleton className="h-10 w-full rounded-md" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Location skeleton */}
                    <div className="bg-card rounded-xl border border-border p-6">
                        <Skeleton className="h-6 w-24 mb-4" />
                        <div className="space-y-4">
                            <div>
                                <Skeleton className="h-4 w-28 mb-1" />
                                <Skeleton className="h-10 w-full rounded-md" />
                            </div>
                            <div>
                                <Skeleton className="h-4 w-44 mb-1" />
                                <Skeleton className="h-10 w-full rounded-md" />
                            </div>
                        </div>
                    </div>

                    {/* Branding skeleton */}
                    <div className="bg-card rounded-xl border border-border p-6">
                        <Skeleton className="h-6 w-24 mb-4" />
                        <div className="space-y-4">
                            <div>
                                <Skeleton className="h-4 w-32 mb-1" />
                                <Skeleton className="h-10 w-full rounded-md" />
                            </div>
                            <div>
                                <Skeleton className="h-4 w-24 mb-1" />
                                <Skeleton className="h-[60px] w-full rounded-md" />
                            </div>
                        </div>
                    </div>

                    {/* Social Links skeleton */}
                    <div className="bg-card rounded-xl border border-border p-6">
                        <Skeleton className="h-6 w-28 mb-4" />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i}>
                                    <Skeleton className="h-4 w-20 mb-1" />
                                    <Skeleton className="h-10 w-full rounded-md" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout
            title="Site Settings"
            subtitle="Manage global configuration"
            actions={
                <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="font-display font-semibold"
                >
                    <Save className="w-4 h-4 mr-2" />
                    {saving ? "Saving..." : "Save Changes"}
                </Button>
            }
        >
            <div className="max-w-2xl space-y-8">
                {/* Contact Information */}
                <motion.div
                    className="bg-card rounded-xl border border-border p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease }}
                >
                    <h2 className="font-display text-lg font-bold text-foreground mb-4">
                        Contact Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                WhatsApp Number *
                            </label>
                            <Input
                                value={settings.whatsapp_number || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, whatsapp_number: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                Sales Email *
                            </label>
                            <Input
                                value={settings.sales_email || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, sales_email: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                Support Email
                            </label>
                            <Input
                                value={settings.support_email || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, support_email: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                Office Phone
                            </label>
                            <Input
                                value={settings.office_phone || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, office_phone: e.target.value })
                                }
                            />
                        </div>
                    </div>
                </motion.div>

                {/* Location */}
                <motion.div
                    className="bg-card rounded-xl border border-border p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.1, ease }}
                >
                    <h2 className="font-display text-lg font-bold text-foreground mb-4">
                        Location
                    </h2>
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                Office Address
                            </label>
                            <Input
                                value={settings.office_address || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, office_address: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                Google Maps Embed URL
                            </label>
                            <Input
                                value={settings.google_maps_embed || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, google_maps_embed: e.target.value })
                                }
                            />
                        </div>
                    </div>
                </motion.div>

                {/* Branding */}
                <motion.div
                    className="bg-card rounded-xl border border-border p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.2, ease }}
                >
                    <h2 className="font-display text-lg font-bold text-foreground mb-4">
                        Branding
                    </h2>
                    <div className="space-y-4">
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">
                                Company Tagline
                            </label>
                            <Input
                                value={settings.company_tagline || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, company_tagline: e.target.value })
                                }
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1 block text-muted-foreground">Footer Text</label>
                            <textarea
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[60px]"
                                value={settings.footer_text || ""}
                                onChange={(e) =>
                                    setSettings({ ...settings, footer_text: e.target.value })
                                }
                            />
                        </div>
                    </div>
                </motion.div>

                {/* Announcement Banner */}
                <motion.div
                    className="bg-card rounded-xl border border-border p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.25, ease }}
                >
                    <div className="flex items-start justify-between gap-4 mb-4">
                        <div>
                            <h2 className="font-display text-lg font-bold text-foreground">
                                Announcement Banner
                            </h2>
                            <p className="text-xs text-muted-foreground mt-1">
                                Show a short global notice across the public site.
                            </p>
                        </div>
                        <div className="flex items-center gap-3 rounded-full border border-border px-3 py-2">
                            <Switch
                                checked={settings.announcement_banner_enabled ?? false}
                                onCheckedChange={(checked) =>
                                    setSettings({
                                        ...settings,
                                        announcement_banner_enabled: checked,
                                    })
                                }
                            />
                            <span className="text-sm font-medium">
                                {settings.announcement_banner_enabled ? "Enabled" : "Disabled"}
                            </span>
                        </div>
                    </div>
                    <div>
                        <label className="text-sm font-medium mb-1 block text-muted-foreground">
                            Banner Message
                        </label>
                        <p className="text-xs text-muted-foreground mb-2">
                            Add one message per line to create a rotating ticker.
                        </p>
                        <textarea
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[96px]"
                            placeholder={"Example: Eid holiday closure on Wednesday and Thursday.\nNew model launch arriving next week."}
                            value={settings.announcement_banner_message || ""}
                            onChange={(e) =>
                                setSettings({
                                    ...settings,
                                    announcement_banner_message: e.target.value,
                                })
                            }
                        />
                    </div>
                </motion.div>

                {/* Social Links */}
                <motion.div
                    className="bg-card rounded-xl border border-border p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.3, ease }}
                >
                    <h2 className="font-display text-lg font-bold text-foreground mb-4">
                        Social Links
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {(["facebook", "instagram", "linkedin", "youtube"] as const).map(
                            (platform) => (
                                <div key={platform}>
                                    <label className="text-sm font-medium mb-1 block capitalize text-muted-foreground">
                                        {platform}
                                    </label>
                                    <Input
                                        value={
                                            (
                                                settings.social_links as Record<string, string>
                                            )?.[platform] || ""
                                        }
                                        onChange={(e) =>
                                            setSettings({
                                                ...settings,
                                                social_links: {
                                                    ...(settings.social_links as Record<string, string>),
                                                    [platform]: e.target.value,
                                                },
                                            })
                                        }
                                        placeholder={`https://${platform}.com/...`}
                                    />
                                </div>
                            )
                        )}
                    </div>
                </motion.div>

                {/* Hero Slides */}
                <motion.div
                    className="bg-card rounded-xl border border-border p-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.4, ease }}
                >
                    <div className="mb-4">
                        <h2 className="font-display text-lg font-bold text-foreground">
                            Hero Slides
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                            Upload and manage homepage hero images. They auto-upload to Cloudinary CDN with optimization.
                        </p>
                    </div>
                    <HeroSlidesManager
                        slides={heroSlides}
                        onChange={setHeroSlides}
                    />
                </motion.div>
            </div>
        </AdminLayout>
    );
};

export default AdminSettings;
