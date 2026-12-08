"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import AdminLayout from "@/components/admin/AdminLayout";
import StatusBadge from "@/components/admin/StatusBadge";
import AvatarLabel from "@/components/admin/AvatarLabel";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Search,
    MoreVertical,
    Download,
    Trash2,
    Phone,
    Mail,
    MessageCircle,
    RefreshCw,
    Send,
} from "lucide-react";
import { getStorageUrl } from "@/lib/supabase/storage";
import { toast } from "@/hooks/use-toast";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { Inquiry } from "@/lib/supabase/types";

const statusOptions = [
    { value: "new", label: "Received" },
    { value: "in-progress", label: "In Review" },
    { value: "converted", label: "Responded" },
] as const;

type FilterTab = "all" | "new" | "in-progress" | "converted";

type InquiryWithProduct = Inquiry & {
    product: {
        id: string;
        name: string;
        slug: string;
        brand: string;
        thumbnail?: string | null;
    } | null;
};

type InquiryDraft = {
    status: Inquiry["status"];
};

function normalizeStatusBucket(status: Inquiry["status"]): Exclude<FilterTab, "all"> {
    if (status === "new") return "new";
    if (status === "contacted" || status === "in-progress") return "in-progress";
    return "converted";
}

function getInquiryNote(message: string | null | undefined, productSlug?: string | null) {
    if (!message) return null;

    const lines = message
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

    if (lines.length === 0) return null;

    const metadataPrefixes = [
        "Company:",
        "Request Type:",
        "Vehicle Category:",
        "Selected Product ID:",
        "Requested Product Slug:",
    ];

    const cleaned: string[] = [];
    for (const line of lines) {
        if (metadataPrefixes.some((prefix) => line.startsWith(prefix))) {
            continue;
        }
        if (/^Product:\s*/i.test(line)) {
            let rest = line.replace(/^Product:\s*/i, "").trim();
            if (productSlug && rest.toLowerCase().startsWith(productSlug.toLowerCase())) {
                rest = rest.slice(productSlug.length).trim();
            } else if (!rest.includes(" ")) {
                // Single slug token like "m1-series" with no message after it
                rest = "";
            }
            if (rest) cleaned.push(rest);
            continue;
        }
        cleaned.push(line);
    }

    return cleaned.length > 0 ? cleaned.join("\n") : null;
}

function toWhatsAppHref(phone: string) {
    const digits = phone.replace(/\D/g, "");
    if (!digits) return null;
    const normalized = digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
}

const AdminInquiries = () => {
    const searchParams = useSearchParams();
    const inquiryIdFromUrl = searchParams.get("inquiryId");

    const [inquiries, setInquiries] = useState<InquiryWithProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState<FilterTab>("all");
    const [detailOpen, setDetailOpen] = useState(false);
    const [selected, setSelected] = useState<InquiryWithProduct | null>(null);
    const [handledDeepLinkId, setHandledDeepLinkId] = useState<string | null>(null);
    const [draft, setDraft] = useState<InquiryDraft>({
        status: "new",
    });
    const [replyMessage, setReplyMessage] = useState("");
    const [sendingReply, setSendingReply] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [deleteAllOpen, setDeleteAllOpen] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setFetchError(null);
        const res = await fetch("/api/admin/inquiries", {
            credentials: "same-origin",
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
            setFetchError(
                typeof payload?.error === "string"
                    ? payload.error
                    : "Could not load inquiries"
            );
            setInquiries([]);
        } else {
            const raw = (payload.inquiries as InquiryWithProduct[]) || [];
            const deduped = Array.from(new Map(raw.map((row) => [row.id, row])).values());
            setInquiries(deduped);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    useEffect(() => {
        if (!inquiryIdFromUrl || inquiryIdFromUrl === handledDeepLinkId || loading) {
            return;
        }
        const target = inquiries.find((inquiry) => inquiry.id === inquiryIdFromUrl);
        if (target) {
            setSelected(target);
            setDetailOpen(true);
            setHandledDeepLinkId(inquiryIdFromUrl);
        }
    }, [inquiries, inquiryIdFromUrl, handledDeepLinkId, loading]);

    useEffect(() => {
        if (!selected || !detailOpen) return;
        setDraft({
            status: selected.status === "contacted" ? "in-progress" : selected.status,
        });
        setReplyMessage("");
    }, [selected, detailOpen]);

    const counts = useMemo(() => {
        const result = { all: inquiries.length, new: 0, "in-progress": 0, converted: 0 };
        for (const item of inquiries) {
            result[normalizeStatusBucket(item.status)]++;
        }
        return result;
    }, [inquiries]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return inquiries.filter((item) => {
            if (filterStatus !== "all" && normalizeStatusBucket(item.status) !== filterStatus) {
                return false;
            }
            if (!q) return true;
            return (
                item.full_name.toLowerCase().includes(q) ||
                item.city.toLowerCase().includes(q) ||
                item.phone.toLowerCase().includes(q) ||
                (item.product?.name || "").toLowerCase().includes(q) ||
                (item.product?.slug || "").toLowerCase().includes(q)
            );
        });
    }, [inquiries, filterStatus, search]);

    const openDetail = (item: InquiryWithProduct) => {
        setSelected(item);
        setDetailOpen(true);
    };

    const exportCsv = () => {
        const headers = [
            "full_name",
            "phone",
            "email",
            "city",
            "inquiry_type",
            "product_id",
            "product_name",
            "product_slug",
            "status",
            "assigned_to",
            "follow_up_date",
            "source",
            "created_at",
            "message",
        ];

        const escapeCell = (value: string | null | undefined) =>
            `"${(value ?? "").replace(/"/g, '""')}"`;

        const rows = filtered.map((item) => [
            item.full_name,
            item.phone,
            item.email,
            item.city,
            item.inquiry_type,
            item.product_id,
            item.product?.name || "",
            item.product?.slug || "",
            item.status,
            item.assigned_to,
            item.follow_up_date,
            item.source,
            item.created_at,
            item.message,
        ]);

        const csv = [
            headers.join(","),
            ...rows.map((row) => row.map((cell) => escapeCell(cell || "")).join(",")),
        ].join("\n");

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const saveInquiryChanges = async () => {
        if (!selected) return;
        setSaving(true);

        const response = await fetch(`/api/admin/inquiries/${selected.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                status: draft.status,
            }),
        });

        const payload = await response.json().catch(() => ({}));
        setSaving(false);

        if (!response.ok) {
            toast({
                title: "Error",
                description: payload?.error || "Could not save inquiry",
                variant: "destructive",
            });
            return;
        }

        const updated = payload?.inquiry as Inquiry | undefined;
        if (updated) {
            setSelected((prev) => (prev ? { ...prev, ...updated } : prev));
        }

        await fetchData();
        toast({ title: "Status updated" });
    };

    const sendEmailReply = async () => {
        if (!selected || !replyMessage.trim()) return;
        setSendingReply(true);

        const response = await fetch(`/api/admin/inquiries/${selected.id}/reply`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: replyMessage.trim() }),
        });

        const payload = await response.json().catch(() => ({}));
        setSendingReply(false);

        if (!response.ok) {
            toast({
                title: "Failed to send email",
                description: payload?.error || "Could not send reply email",
                variant: "destructive",
            });
            return;
        }

        setReplyMessage("");
        setDraft({ status: "converted" });
        setSelected((prev) => (prev ? { ...prev, status: "converted" } : prev));
        await fetchData();
        toast({
            title: "Reply sent",
            description: `Email sent to ${selected.email} and status updated to Responded.`,
        });
    };

    const deleteInquiry = async (inquiry?: InquiryWithProduct) => {
        const target = inquiry ?? selected;
        if (!target) return;

        const confirmed = window.confirm(
            "Delete this inquiry permanently? This action cannot be undone."
        );
        if (!confirmed) return;

        setDeleting(true);
        const response = await fetch(`/api/admin/inquiries/${target.id}`, {
            method: "DELETE",
        });
        const payload = await response.json().catch(() => ({}));
        setDeleting(false);

        if (!response.ok) {
            toast({
                title: "Error",
                description: payload?.error || "Could not delete inquiry",
                variant: "destructive",
            });
            return;
        }

        toast({ title: "Inquiry deleted" });
        if (selected?.id === target.id) {
            setDetailOpen(false);
            setSelected(null);
        }
        await fetchData();
    };

    const executeDeleteAll = async () => {
        if (deleteConfirmText.trim() !== "DELETE") return;
        setBulkDeleting(true);
        const response = await fetch("/api/admin/inquiries/bulk-delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                scope: "all",
                filterStatus: null,
            }),
        });
        const payload = await response.json().catch(() => ({}));
        setBulkDeleting(false);

        if (!response.ok) {
            toast({
                title: "Error",
                description: payload?.error || "Could not delete inquiries",
                variant: "destructive",
            });
            return;
        }

        setDeleteAllOpen(false);
        setDeleteConfirmText("");
        if (detailOpen && selected) {
            setDetailOpen(false);
            setSelected(null);
        }
        toast({
            title: "Inquiries deleted",
            description: `Deleted ${payload.deletedCount} inquiry/inquiries.`,
        });
        await fetchData();
    };

    const filterChips: { key: FilterTab; label: string; count: number }[] = [
        { key: "all", label: "All", count: counts.all },
        { key: "new", label: "Received", count: counts.new },
        { key: "in-progress", label: "In Review", count: counts["in-progress"] },
        { key: "converted", label: "Responded", count: counts.converted },
    ];

    return (
        <AdminLayout
            title="Inquiries"
            subtitle={
                loading
                    ? <span className="inline-block h-4 w-40 rounded admin-skeleton align-middle" />
                    : `${inquiries.length} total inquiries`
            }
            useContentCard={false}
            actions={
                <div ref={menuRef} className="relative">
                    <button
                        type="button"
                        aria-label="More inquiry actions"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted transition-colors"
                    >
                        <MoreVertical className="w-5 h-5" />
                    </button>
                    {menuOpen && (
                        <div className="absolute left-0 lg:left-auto lg:right-0 top-12 z-40 w-52 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card shadow-lg py-1.5 overflow-hidden">
                            <button
                                type="button"
                                onClick={() => {
                                    setMenuOpen(false);
                                    exportCsv();
                                }}
                                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors text-left min-h-[44px]"
                            >
                                <Download className="w-4 h-4 text-muted-foreground" />
                                Export CSV
                            </button>
                            <div className="my-1 border-t border-border" />
                            <button
                                type="button"
                                disabled={inquiries.length === 0}
                                onClick={() => {
                                    setMenuOpen(false);
                                    setDeleteConfirmText("");
                                    setDeleteAllOpen(true);
                                }}
                                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-500/10 disabled:opacity-40 transition-colors text-left min-h-[44px]"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete all inquiries
                            </button>
                        </div>
                    )}
                </div>
            }
        >
            <div className="space-y-4 pb-24 md:pb-8">
                {fetchError && (
                    <div
                        className="rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-center justify-between gap-3"
                        role="alert"
                    >
                        <span>{fetchError}</span>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => void fetchData()}
                        >
                            <RefreshCw className="w-4 h-4 mr-1.5" /> Try again
                        </Button>
                    </div>
                )}

                {/* Search + Status Filter Chips */}
                <div className="rounded-xl border border-border bg-card p-3 sm:p-4 space-y-3">
                    <div className="relative w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Search name, city or phone"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10 h-11 w-full"
                        />
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                        {filterChips.map((chip) => {
                            const active = filterStatus === chip.key;
                            return (
                                <button
                                    key={chip.key}
                                    type="button"
                                    onClick={() => setFilterStatus(chip.key)}
                                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors min-h-[40px] ${
                                        active
                                            ? "bg-accent text-accent-foreground border border-primary/30"
                                            : "bg-muted text-muted-foreground hover:text-foreground border border-transparent"
                                    }`}
                                >
                                    <span>{chip.label}</span>
                                    <span className="rounded-full bg-card/80 px-1.5 py-0.5 text-[11px] tabular-nums">
                                        {chip.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mobile Compact List (< 768px) — page scrolls, no nested scrollbars */}
                <div className="md:hidden rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                    {loading ? (
                        Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="p-4 flex items-center justify-between gap-3 h-[72px]">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full admin-skeleton" />
                                    <div className="space-y-1.5">
                                        <div className="h-3.5 w-28 rounded admin-skeleton" />
                                        <div className="h-3 w-20 rounded admin-skeleton" />
                                    </div>
                                </div>
                                <div className="h-6 w-20 rounded-full admin-skeleton" />
                            </div>
                        ))
                    ) : filtered.length === 0 ? (
                        <div className="py-12 px-4 text-center text-sm text-muted-foreground">
                            No inquiries found
                        </div>
                    ) : (
                        filtered.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => openDetail(item)}
                                className="w-full px-4 py-3.5 min-h-[72px] flex items-center justify-between gap-3 text-left hover:bg-muted transition-colors"
                            >
                                <AvatarLabel
                                    name={item.full_name}
                                    subtitle={`${item.city}, ${item.inquiry_type}`}
                                />
                                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                    <StatusBadge status={item.status} />
                                    <span className="text-[11px] font-mono text-muted-foreground">
                                        {new Date(item.created_at).toLocaleDateString()}
                                    </span>
                                </div>
                            </button>
                        ))
                    )}
                </div>

                {/* Desktop Table (768px and up) */}
                <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[840px]">
                            <thead className="bg-background border-b border-border h-12">
                                <tr>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Name</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Contact</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">City</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Type</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Product</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Status</th>
                                    <th className="px-4 py-3 text-left admin-overline text-muted-foreground">Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i} className="h-16">
                                            <td colSpan={7} className="px-4 py-3">
                                                <div className="h-10 w-full rounded admin-skeleton" />
                                            </td>
                                        </tr>
                                    ))
                                ) : filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                                            No inquiries found
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((row) => (
                                        <tr
                                            key={row.id}
                                            onClick={() => openDetail(row)}
                                            className="h-16 hover:bg-muted transition-colors cursor-pointer"
                                        >
                                            <td className="px-4 py-3">
                                                <AvatarLabel name={row.full_name} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-mono text-xs text-foreground">{row.phone}</div>
                                                {row.email && (
                                                    <div className="text-xs text-muted-foreground truncate max-w-[180px]">
                                                        {row.email}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-foreground">{row.city}</td>
                                            <td className="px-4 py-3 text-sm capitalize text-foreground">{row.inquiry_type}</td>
                                            <td className="px-4 py-3 text-sm text-muted-foreground">
                                                {row.product?.name || "General"}
                                            </td>
                                            <td className="px-4 py-3">
                                                <StatusBadge status={row.status} />
                                            </td>
                                            <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                                                {new Date(row.created_at).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Detail Drawer (Desktop) / Modal (Mobile) */}
            <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
                <DialogContent className="admin-edit-drawer p-0 gap-0 overflow-hidden flex flex-col">
                    <DialogTitle className="sr-only">Inquiry Details</DialogTitle>
                    <header className="border-b border-border px-5 py-4 flex-shrink-0">
                        <h3 className="font-display text-lg font-bold text-foreground">
                            {selected?.full_name || "Inquiry Details"}
                        </h3>
                        <p className="mt-0.5 text-xs font-mono text-muted-foreground">
                            {selected?.public_ref || selected?.id}
                        </p>
                    </header>

                    {selected && (
                        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                            {/* Quick Contact Actions */}
                            <div className="grid grid-cols-3 gap-2">
                                <a
                                    href={`tel:${selected.phone}`}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground hover:bg-muted min-h-[44px]"
                                >
                                    <Phone className="w-4 h-4 text-primary" /> Call
                                </a>
                                {toWhatsAppHref(selected.phone) ? (
                                    <a
                                        href={toWhatsAppHref(selected.phone)!}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground hover:bg-muted min-h-[44px]"
                                    >
                                        <MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp
                                    </a>
                                ) : (
                                    <span className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-muted px-3 py-2.5 text-xs text-muted-foreground min-h-[44px]">
                                        WhatsApp
                                    </span>
                                )}
                                {selected.email ? (
                                    <a
                                        href={`mailto:${selected.email}`}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground hover:bg-muted min-h-[44px]"
                                    >
                                        <Mail className="w-4 h-4 text-primary" /> Email
                                    </a>
                                ) : (
                                    <span className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border bg-muted px-3 py-2.5 text-xs text-muted-foreground min-h-[44px]">
                                        No Email
                                    </span>
                                )}
                            </div>

                            {/* Label / Value Rows */}
                            <div className="divide-y divide-border rounded-xl border border-border bg-card">
                                {[
                                    { label: "Phone", value: selected.phone, mono: true },
                                    { label: "Email", value: selected.email || "Not provided" },
                                    { label: "City", value: selected.city },
                                    { label: "Type", value: selected.inquiry_type, cap: true },
                                    { label: "Product", value: selected.product?.name || "General" },
                                    { label: "Source", value: selected.source, cap: true },
                                    { label: "Date", value: new Date(selected.created_at).toLocaleString() },
                                ].map((row) => (
                                    <div key={row.label} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                                        <span className="text-muted-foreground">{row.label}</span>
                                        <span
                                            className={`font-medium text-foreground text-right break-all ${
                                                row.mono ? "font-mono text-xs" : ""
                                            } ${row.cap ? "capitalize" : ""}`}
                                        >
                                            {row.value}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {getInquiryNote(selected.message, selected.product?.slug) && (
                                <div>
                                    <h4 className="text-xs font-medium text-muted-foreground mb-1.5">Message</h4>
                                    <div className="rounded-lg bg-muted p-3 text-sm leading-6 text-foreground whitespace-pre-line">
                                        {getInquiryNote(selected.message, selected.product?.slug)}
                                    </div>
                                </div>
                            )}

                            {selected.product && (
                                <div>
                                    <h4 className="text-xs font-medium text-muted-foreground mb-1.5">Referred Product</h4>
                                    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5">
                                        {selected.product.thumbnail ? (
                                            <Image
                                                src={getStorageUrl(selected.product.thumbnail)}
                                                alt={selected.product.name}
                                                width={48}
                                                height={48}
                                                className="h-12 w-12 rounded-lg object-cover bg-muted border border-border flex-shrink-0"
                                            />
                                        ) : (
                                            <div className="h-12 w-12 rounded-lg bg-muted border border-border flex-shrink-0" />
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-foreground truncate">
                                                {selected.product.name}
                                            </p>
                                            <p className="text-xs uppercase text-muted-foreground">
                                                {selected.product.brand}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Status</label>
                                    <select
                                        className="h-11 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground"
                                        value={draft.status}
                                        onChange={(e) =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                status: e.target.value as Inquiry["status"],
                                            }))
                                        }
                                    >
                                        {statusOptions.map((s) => (
                                            <option key={s.value} value={s.value}>
                                                {s.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-xs font-medium text-muted-foreground">
                                        Reply via Email
                                    </label>
                                    {selected.email ? (
                                        <>
                                            <textarea
                                                className="min-h-[104px] w-full rounded-md border border-border bg-card px-3 py-2 text-sm resize-y"
                                                value={replyMessage}
                                                onChange={(e) => setReplyMessage(e.target.value)}
                                                placeholder={`Write your reply to ${selected.email}...`}
                                            />
                                            <Button
                                                type="button"
                                                disabled={!replyMessage.trim() || sendingReply || saving || deleting}
                                                onClick={() => void sendEmailReply()}
                                                className="w-full min-h-[44px] bg-primary hover:bg-[hsl(var(--primary-hover))] gap-2"
                                            >
                                                <Send className="w-4 h-4" />
                                                {sendingReply ? "Sending email..." : "Send Reply & Mark Responded"}
                                            </Button>
                                        </>
                                    ) : (
                                        <p className="rounded-lg border border-border bg-muted px-3 py-2.5 text-xs text-muted-foreground">
                                            No email address on file for this customer. Use Call or WhatsApp above.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <footer className="flex-shrink-0 border-t border-border px-4 sm:px-5 py-3 bg-card flex flex-wrap items-center justify-between gap-2">
                        <Button
                            variant="destructive"
                            size="sm"
                            className="min-h-[44px]"
                            onClick={() => void deleteInquiry()}
                            disabled={saving || sendingReply || deleting}
                        >
                            {deleting ? "Deleting..." : "Delete"}
                        </Button>
                        <div className="flex items-center gap-2">
                            <DialogClose asChild>
                                <Button variant="outline" size="sm" className="min-h-[44px]" disabled={saving || sendingReply || deleting}>
                                    Close
                                </Button>
                            </DialogClose>
                            <Button
                                variant="outline"
                                size="sm"
                                className="min-h-[44px]"
                                onClick={() => void saveInquiryChanges()}
                                disabled={saving || sendingReply || deleting}
                            >
                                {saving ? "Saving..." : "Save status"}
                            </Button>
                        </div>
                    </footer>
                </DialogContent>
            </Dialog>

            {/* Delete All Confirmation Modal (requires typing DELETE) */}
            <Dialog open={deleteAllOpen} onOpenChange={setDeleteAllOpen}>
                <DialogContent className="max-w-[480px] p-6 space-y-4">
                    <DialogHeader>
                        <DialogTitle className="font-display text-xl font-bold text-foreground">
                            Delete all inquiries
                        </DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        This will permanently delete <span className="font-semibold text-foreground">{inquiries.length}</span>{" "}
                        {inquiries.length === 1 ? "inquiry" : "inquiries"}. This action cannot be undone.
                    </p>
                    <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                            Type <span className="font-mono font-semibold text-foreground">DELETE</span> to confirm
                        </label>
                        <Input
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder="DELETE"
                            className="font-mono h-11"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="outline" onClick={() => setDeleteAllOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={deleteConfirmText.trim() !== "DELETE" || bulkDeleting}
                            onClick={() => void executeDeleteAll()}
                        >
                            {bulkDeleting ? "Deleting..." : "Delete all"}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
};

export default AdminInquiries;
