"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { ICON_NAMES, TONES, emptyLike } from "@/lib/siteContent";
import { humanizeKey, isLongTextField, moveItem } from "@/lib/validation/siteLinks";

type Json = unknown;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const IMAGE_KEYS = /^(image|logo)$|Image$/;

const selectClass = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

interface FieldProps {
    name: string;
    template: Json;
    value: Json;
    onChange: (next: Json) => void;
}

/** Title shown on a collapsed list item: first non-empty title, name or label. */
function itemTitle(item: Json, index: number): string {
    if (isRecord(item)) {
        for (const key of ["title", "name", "label"]) {
            const v = item[key];
            if (typeof v === "string" && v.trim()) return v;
        }
    }
    return `Item ${index + 1}`;
}

function StringField({ name, template, value, onChange }: FieldProps) {
    const id = useId();
    const text = typeof value === "string" ? value : "";
    const tpl = typeof template === "string" ? template : "";
    const label = humanizeKey(name);
    if (name === "icon") {
        return (
            <div className="space-y-1.5">
                <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
                <select id={id} className={selectClass} value={text} onChange={(e) => onChange(e.target.value)}>
                    {!(ICON_NAMES as readonly string[]).includes(text) && <option value={text}>{text || "Choose an icon"}</option>}
                    {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
            </div>
        );
    }
    if (name === "tone") {
        return (
            <div className="space-y-1.5">
                <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
                <select id={id} className={selectClass} value={text} onChange={(e) => onChange(e.target.value)}>
                    {!(TONES as readonly string[]).includes(text) && <option value={text}>{text || "Choose a tone"}</option>}
                    {TONES.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
            </div>
        );
    }
    if (IMAGE_KEYS.test(name)) {
        return <ImageUploadField id={id} label={label} value={text} onChange={onChange} folder="alnasirmotors/content" />;
    }
    return (
        <div className="space-y-1.5">
            <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
            {isLongTextField(name, tpl) || text.length > 70 ? (
                <textarea
                    id={id}
                    rows={Math.min(8, Math.max(3, Math.ceil(text.length / 80)))}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={text}
                    onChange={(e) => onChange(e.target.value)}
                />
            ) : (
                <Input id={id} value={text} onChange={(e) => onChange(e.target.value)} />
            )}
        </div>
    );
}

function RowControls({ index, count, onMove, onRemove, what }: { index: number; count: number; onMove: (to: number) => void; onRemove: () => void; what: string }) {
    return (
        <div className="flex flex-shrink-0 items-center gap-0.5">
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8" disabled={index === 0} aria-label={`Move ${what} up`} onClick={() => onMove(index - 1)}><ChevronUp className="h-4 w-4" /></Button>
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8" disabled={index === count - 1} aria-label={`Move ${what} down`} onClick={() => onMove(index + 1)}><ChevronDown className="h-4 w-4" /></Button>
            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label={`Remove ${what}`} onClick={onRemove}><Trash2 className="h-4 w-4" /></Button>
        </div>
    );
}

function StringList({ name, value, onChange }: { name: string; value: string[]; onChange: (next: string[]) => void }) {
    const label = humanizeKey(name);
    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">{label}</legend>
            {value.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                    <Input aria-label={`${label} ${i + 1}`} value={item} onChange={(e) => onChange(value.map((v, j) => (j === i ? e.target.value : v)))} />
                    <RowControls index={i} count={value.length} what={`${label} ${i + 1}`} onMove={(to) => onChange(moveItem(value, i, to))} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
                </div>
            ))}
            <Button type="button" size="sm" variant="outline" onClick={() => onChange([...value, ""])}><Plus className="mr-1.5 h-4 w-4" />Add</Button>
        </fieldset>
    );
}

function ObjectList({ name, template, value, onChange }: { name: string; template: Record<string, unknown>; value: Record<string, unknown>[]; onChange: (next: Record<string, unknown>[]) => void }) {
    const label = humanizeKey(name);
    const [open, setOpen] = useState<Set<number>>(new Set());
    const toggle = (i: number) => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
    return (
        <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">{label} ({value.length})</legend>
            {value.map((item, i) => {
                const expanded = open.has(i);
                return (
                    <div key={i} className="rounded-lg border border-border bg-card">
                        <div className="flex items-center gap-1 p-1.5">
                            <button type="button" aria-expanded={expanded} onClick={() => toggle(i)} className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm font-medium hover:bg-muted">
                                <ChevronDown className={`h-4 w-4 flex-shrink-0 transition-transform ${expanded ? "" : "-rotate-90"}`} />
                                <span className="truncate">{itemTitle(item, i)}</span>
                            </button>
                            <RowControls index={i} count={value.length} what={itemTitle(item, i)} onMove={(to) => { onChange(moveItem(value, i, to)); setOpen(new Set()); }} onRemove={() => { onChange(value.filter((_, j) => j !== i)); setOpen(new Set()); }} />
                        </div>
                        {expanded && (
                            <div className="space-y-4 border-t border-border p-3">
                                <ObjectFields template={template} value={item} onChange={(next) => onChange(value.map((v, j) => (j === i ? next : v)))} />
                            </div>
                        )}
                    </div>
                );
            })}
            <Button type="button" size="sm" variant="outline" onClick={() => { onChange([...value, emptyLike(template)]); setOpen(new Set([value.length])); }}><Plus className="mr-1.5 h-4 w-4" />Add item</Button>
        </fieldset>
    );
}

function ObjectFields({ template, value, onChange }: { template: Record<string, unknown>; value: Record<string, unknown>; onChange: (next: Record<string, unknown>) => void }) {
    return (
        <>
            {Object.entries(template).map(([key, tpl]) => (
                <ContentField key={key} name={key} template={tpl} value={value[key]} onChange={(next) => onChange({ ...value, [key]: next })} />
            ))}
        </>
    );
}

/** Renders any value of the content model, driven by the shape of its default. */
export function ContentField({ name, template, value, onChange }: FieldProps) {
    if (Array.isArray(template)) {
        const list = Array.isArray(value) ? value : [];
        const first = template[0];
        if (isRecord(first)) {
            return <ObjectList name={name} template={first} value={list.filter(isRecord)} onChange={onChange} />;
        }
        return <StringList name={name} value={list.map((v) => (typeof v === "string" ? v : ""))} onChange={onChange} />;
    }
    if (isRecord(template)) {
        const obj = isRecord(value) ? value : {};
        return (
            <div className="space-y-4 rounded-lg border border-border p-4">
                <p className="text-sm font-semibold text-foreground">{humanizeKey(name)}</p>
                <ObjectFields template={template} value={obj} onChange={onChange} />
            </div>
        );
    }
    return <StringField name={name} template={template} value={value} onChange={onChange} />;
}

/** Editor for one whole section. */
export default function ContentFieldEditor({ template, value, onChange }: { template: Record<string, unknown>; value: Record<string, unknown>; onChange: (next: Record<string, unknown>) => void }) {
    return (
        <div className="space-y-5">
            <ObjectFields template={template} value={value} onChange={onChange} />
        </div>
    );
}
