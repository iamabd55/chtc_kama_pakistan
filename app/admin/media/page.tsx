"use client";

import { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import DataTable from "@/components/admin/DataTable";
import StatusBadge from "@/components/admin/StatusBadge";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { GALLERY_CATEGORIES, type MediaTable } from "@/lib/validation/media";
import { getStorageUrl } from "@/lib/supabase/storage";

type Row = { id: string; display_order: number; is_active: boolean } & Record<string, unknown>;

const TABS: { table: MediaTable; label: string; singular: string }[] = [
    { table: "gallery_items", label: "Gallery", singular: "gallery image" },
    { table: "client_logos", label: "Client logos", singular: "client logo" },
    { table: "certifications", label: "Certifications", singular: "certification" },
];

const str = (v: unknown) => (typeof v === "string" ? v : "");
const thumb = (v: unknown) => {
    const s = str(v);
    return !s ? "" : s.startsWith("/") || /^https?:\/\//i.test(s) ? s : getStorageUrl(s);
};

const blankFor = (table: MediaTable): Record<string, unknown> => ({
    gallery_items: { title: "", image_url: "", category: "product", display_order: 0, is_active: true },
    client_logos: { name: "", logo_url: "", website_url: "", display_order: 0, is_active: true },
    certifications: { title: "", thumbnail_url: "", document_url: "", description: "", display_order: 0, is_active: true },
})[table];

const selectClass = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

export default function AdminMediaPage() {
    const [table, setTable] = useState<MediaTable>("gallery_items");
    const [rows, setRows] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
    const [saving, setSaving] = useState(false);

    const tab = TABS.find((t) => t.table === table)!;

    const fetchRows = useCallback(async (t: MediaTable) => {
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/media?table=${t}`, { credentials: "include" });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Could not load");
            setRows(json.rows as Row[]);
        } catch (err) {
            setRows([]);
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not load", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, []);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void fetchRows(table); }, [table, fetchRows]);

    const call = async (method: "POST" | "PATCH" | "DELETE", payload: Record<string, unknown>) => {
        const url = method === "DELETE" ? `/api/admin/media?table=${table}&id=${payload.id}` : "/api/admin/media";
        const res = await fetch(url, {
            method,
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: method === "DELETE" ? undefined : JSON.stringify({ table, ...payload }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Request failed");
    };

    const save = async () => {
        if (!editing) return;
        setSaving(true);
        try {
            const { id, created_at: _c, updated_at: _u, ...row } = editing as Record<string, unknown>;
            void _c; void _u;
            if (id) await call("PATCH", { id, row });
            else await call("POST", { row });
            toast({ title: id ? `${tab.singular} updated` : `${tab.singular} added` });
            setOpen(false);
            setEditing(null);
            await fetchRows(table);
        } catch (err) {
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not save", variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (row: Row) => {
        try {
            await call("PATCH", { id: row.id, row: { is_active: !row.is_active } });
            setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)));
        } catch (err) {
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not update", variant: "destructive" });
        }
    };

    const remove = async (row: Row) => {
        if (!window.confirm(`Delete this ${tab.singular}? This cannot be undone.`)) return;
        try {
            await call("DELETE", { id: row.id });
            toast({ title: `${tab.singular} deleted` });
            await fetchRows(table);
        } catch (err) {
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not delete", variant: "destructive" });
        }
    };

    const imageKey = table === "gallery_items" ? "image_url" : table === "client_logos" ? "logo_url" : "thumbnail_url";
    const titleKey = table === "client_logos" ? "name" : "title";

    const columns = [
        {
            header: "Image",
            accessor: (row: Row) =>
                thumb(row[imageKey]) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb(row[imageKey])} alt="" className="h-10 w-16 rounded border border-border bg-muted object-contain" loading="lazy" />
                ) : (
                    <span className="text-xs text-muted-foreground">None</span>
                ),
        },
        { header: table === "client_logos" ? "Name" : "Title", accessor: (row: Row) => <span className="font-medium">{str(row[titleKey])}</span> },
        ...(table === "gallery_items" ? [{ header: "Category", accessor: (row: Row) => str(row.category) }] : []),
        { header: "Order", accessor: (row: Row) => row.display_order },
        {
            header: "Status",
            accessor: (row: Row) => (
                <div className="flex items-center gap-2">
                    <Switch checked={row.is_active} onCheckedChange={() => toggleActive(row)} aria-label={`Toggle ${str(row[titleKey])} active`} />
                    <StatusBadge status={row.is_active ? "active" : "inactive"} />
                </div>
            ),
        },
        {
            header: "Actions",
            accessor: (row: Row) => (
                <div className="flex gap-2">
                    <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => { setEditing(row); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" aria-label="Delete" className="text-destructive" onClick={() => remove(row)}><Trash2 className="h-4 w-4" /></Button>
                </div>
            ),
        },
    ];

    const set = (patch: Record<string, unknown>) => setEditing((e) => ({ ...(e ?? {}), ...patch }));

    return (
        <AdminLayout
            title="Media"
            subtitle="Gallery images, client logos and certifications shown on the public site"
            actions={<Button onClick={() => { setEditing(blankFor(table)); setOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add {tab.singular}</Button>}
        >
            <div role="tablist" aria-label="Media type" className="mb-4 flex flex-wrap gap-2">
                {TABS.map((t) => (
                    <button
                        key={t.table}
                        role="tab"
                        type="button"
                        aria-selected={t.table === table}
                        onClick={() => setTable(t.table)}
                        className={`min-h-10 rounded-lg border px-4 text-sm font-medium transition-colors ${t.table === table ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <DataTable columns={columns} data={rows} loading={loading} emptyMessage={`No ${tab.label.toLowerCase()} yet.`} />

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="admin-edit-drawer w-[calc(100vw-1.5rem)] max-w-lg max-h-[88vh] p-4 sm:p-6 overflow-hidden">
                    <DialogHeader><DialogTitle>{editing?.id ? "Edit" : "Add"} {tab.singular}</DialogTitle></DialogHeader>
                    {editing && (
                        <div className="space-y-4 overflow-y-auto pr-1 pb-1 max-h-[calc(88vh-4.5rem)]">
                            <div className="space-y-2">
                                <label htmlFor="media_title" className="text-sm font-medium text-foreground">{table === "client_logos" ? "Name" : "Title"}</label>
                                <Input id="media_title" value={str(editing[titleKey])} onChange={(e) => set({ [titleKey]: e.target.value })} />
                            </div>
                            <ImageUploadField
                                id="media_image"
                                label={table === "gallery_items" ? "Image" : table === "client_logos" ? "Logo" : "Thumbnail"}
                                folder="alnasirmotors/media"
                                value={str(editing[imageKey])}
                                onChange={(v) => set({ [imageKey]: v })}
                            />
                            {table === "gallery_items" && (
                                <div className="space-y-2">
                                    <label htmlFor="media_category" className="text-sm font-medium text-foreground">Category</label>
                                    <select id="media_category" className={selectClass} value={str(editing.category)} onChange={(e) => set({ category: e.target.value })}>
                                        {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            )}
                            {table === "client_logos" && (
                                <div className="space-y-2">
                                    <label htmlFor="media_website" className="text-sm font-medium text-foreground">Website (optional)</label>
                                    <Input id="media_website" placeholder="https://..." value={str(editing.website_url)} onChange={(e) => set({ website_url: e.target.value })} />
                                </div>
                            )}
                            {table === "certifications" && (
                                <>
                                    <div className="space-y-2">
                                        <label htmlFor="media_document" className="text-sm font-medium text-foreground">Document link (optional)</label>
                                        <Input id="media_document" placeholder="https://... or /documents/file.pdf" value={str(editing.document_url)} onChange={(e) => set({ document_url: e.target.value })} />
                                    </div>
                                    <div className="space-y-2">
                                        <label htmlFor="media_description" className="text-sm font-medium text-foreground">Description</label>
                                        <textarea id="media_description" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={str(editing.description)} onChange={(e) => set({ description: e.target.value })} />
                                    </div>
                                </>
                            )}
                            <div className="space-y-2">
                                <label htmlFor="media_order" className="text-sm font-medium text-foreground">Display order</label>
                                <Input id="media_order" type="number" min={0} value={Number(editing.display_order) || 0} onChange={(e) => set({ display_order: Number.parseInt(e.target.value || "0", 10) })} />
                                <p className="text-xs text-muted-foreground">Lower numbers appear first.</p>
                            </div>
                            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(editing.is_active)} onChange={(e) => set({ is_active: e.target.checked })} />Active (shown on the site)</label>
                            <div className="flex justify-end pt-1"><Button className="w-full sm:w-auto" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button></div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AdminLayout>
    );
}
