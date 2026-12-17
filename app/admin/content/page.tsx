"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/components/admin/AdminLayout";
import ContentFieldEditor from "@/components/admin/ContentFieldEditor";
import { Button } from "@/components/ui/button";
import { ExternalLink, RotateCcw, Save, TriangleAlert } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { DEFAULT_SITE_CONTENT, SITE_CONTENT_LABELS, isSiteContentKey, mergeContent, type SiteContentKey } from "@/lib/siteContent";

type Section = Record<string, unknown>;

const KEYS = Object.keys(SITE_CONTENT_LABELS) as SiteContentKey[];

export default function AdminContentPage() {
    const [saved, setSaved] = useState<Record<string, Section>>({});
    const [current, setCurrent] = useState<SiteContentKey>("home");
    const [draft, setDraft] = useState<Section>(DEFAULT_SITE_CONTENT.home);
    const [baseline, setBaseline] = useState("");
    const [tableMissing, setTableMissing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const dirty = useMemo(() => !loading && JSON.stringify(draft) !== baseline, [draft, baseline, loading]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/content", { credentials: "include" });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Could not load content");
            setTableMissing(Boolean(json.tableMissing));
            const rows: Record<string, Section> = {};
            for (const row of json.rows as { key: string; value: unknown }[]) {
                if (isSiteContentKey(row.key)) rows[row.key] = mergeContent(DEFAULT_SITE_CONTENT[row.key], row.value) as Section;
            }
            setSaved(rows);
            const initial = rows.home ?? (DEFAULT_SITE_CONTENT.home as Section);
            setDraft(initial);
            setBaseline(JSON.stringify(initial));
        } catch (err) {
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not load content", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial fetch; load() starts by setting the loading flag.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { void load(); }, [load]);

    useEffect(() => {
        if (!dirty) return;
        const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
        window.addEventListener("beforeunload", handler);
        return () => window.removeEventListener("beforeunload", handler);
    }, [dirty]);

    const sectionFor = (key: SiteContentKey): Section => saved[key] ?? (DEFAULT_SITE_CONTENT[key] as Section);

    const switchTo = (key: SiteContentKey) => {
        if (key === current) return;
        if (dirty && !window.confirm("You have unsaved changes in this section. Leave without saving?")) return;
        const next = sectionFor(key);
        setCurrent(key);
        setDraft(next);
        setBaseline(JSON.stringify(next));
    };

    const save = async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/admin/content", {
                method: "PUT",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ key: current, value: draft }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                if (json.tableMissing) setTableMissing(true);
                throw new Error(json.error || "Could not save");
            }
            const value = json.value as Section;
            setSaved((s) => ({ ...s, [current]: value }));
            setDraft(value);
            setBaseline(JSON.stringify(value));
            toast({ title: "Content saved", description: "The live site is updated." });
        } catch (err) {
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not save", variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const reset = async () => {
        if (!window.confirm(`Reset "${SITE_CONTENT_LABELS[current].label}" to the original text? Your saved changes for this section will be removed.`)) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/admin/content?key=${encodeURIComponent(current)}`, { method: "DELETE", credentials: "include" });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(json.error || "Could not reset");
            const original = DEFAULT_SITE_CONTENT[current] as Section;
            setSaved((s) => { const n = { ...s }; delete n[current]; return n; });
            setDraft(original);
            setBaseline(JSON.stringify(original));
            toast({ title: "Section reset to the original text" });
        } catch (err) {
            toast({ title: "Error", description: err instanceof Error ? err.message : "Could not reset", variant: "destructive" });
        } finally {
            setSaving(false);
        }
    };

    const meta = SITE_CONTENT_LABELS[current];

    return (
        <AdminLayout
            title="Page Content"
            subtitle="Edit the text and images shown on the public pages"
            actions={
                <Button onClick={save} disabled={saving || loading || tableMissing || !dirty}>
                    <Save className="mr-2 h-4 w-4" />{saving ? "Saving..." : "Save changes"}
                </Button>
            }
        >
            {tableMissing && (
                <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl border border-border bg-muted p-4 text-sm">
                    <TriangleAlert className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                    <p>
                        The content table has not been created yet, so changes cannot be saved. Create the
                        <code className="mx-1 rounded bg-card px-1">site_content</code>
                        table as described in the README (Database Migration), then reload this page. The site keeps showing its original text until then.
                    </p>
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
                <div>
                    <div className="lg:hidden">
                        <label htmlFor="section-select" className="mb-1.5 block text-sm font-medium text-foreground">Section</label>
                        <select id="section-select" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={current} onChange={(e) => switchTo(e.target.value as SiteContentKey)}>
                            {KEYS.map((k) => <option key={k} value={k}>{SITE_CONTENT_LABELS[k].label}</option>)}
                        </select>
                    </div>
                    <nav aria-label="Content sections" className="hidden rounded-xl border border-border bg-card p-2 lg:block">
                        <ul className="space-y-0.5">
                            {KEYS.map((k) => (
                                <li key={k}>
                                    <button
                                        type="button"
                                        aria-current={k === current ? "true" : undefined}
                                        onClick={() => switchTo(k)}
                                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${k === current ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                                    >
                                        {SITE_CONTENT_LABELS[k].label}
                                        {saved[k] && <span className="h-1.5 w-1.5 rounded-full bg-primary" title="Customised" />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>

                <div className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-foreground">{meta.label}</h2>
                        <div className="flex items-center gap-2">
                            <Link href={meta.path} target="_blank" className="inline-flex min-h-9 items-center gap-1.5 text-sm text-primary hover:underline">
                                View page<ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <Button type="button" size="sm" variant="outline" onClick={reset} disabled={saving || tableMissing || !saved[current]}>
                                <RotateCcw className="mr-1.5 h-4 w-4" />Reset
                            </Button>
                        </div>
                    </div>
                    <p className="mb-5 text-xs text-muted-foreground">
                        Live tokens are replaced on the site: {"{models}"} {"{categories}"} {"{brands}"} {"{dealers}"} {"{cities}"} {"{cityList}"}.
                    </p>
                    {loading ? (
                        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-10 rounded admin-skeleton" />)}</div>
                    ) : (
                        <ContentFieldEditor
                            key={current}
                            template={DEFAULT_SITE_CONTENT[current] as Section}
                            value={draft}
                            onChange={setDraft}
                        />
                    )}
                    {dirty && <p className="mt-5 text-xs text-muted-foreground" role="status">Unsaved changes</p>}
                </div>
            </div>
        </AdminLayout>
    );
}
