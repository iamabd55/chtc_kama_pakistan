"use client";

import { useRef, useState } from "react";
import { GripVertical, Trash2, Plus, ClipboardPaste } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    COMMON_SPEC_LABELS,
    FEATURE_MAX_LENGTH,
    SpecRow,
    nextRowId,
    parseFeaturesText,
    parseSpecsText,
} from "@/lib/productFormHelpers";

interface Props {
    featureRows: string[];
    onFeatureRowsChange: (rows: string[]) => void;
    specRows: SpecRow[];
    onSpecRowsChange: (rows: SpecRow[]) => void;
}

export default function ProductSpecsFeaturesFields({
    featureRows,
    onFeatureRowsChange,
    specRows,
    onSpecRowsChange,
}: Props) {
    const featureRefs = useRef<(HTMLInputElement | null)[]>([]);
    const [dragFeatureIdx, setDragFeatureIdx] = useState<number | null>(null);
    const [dragSpecIdx, setDragSpecIdx] = useState<number | null>(null);
    const [pasteModalOpen, setPasteModalOpen] = useState(false);
    const [pasteText, setPasteText] = useState("");

    const rows = featureRows.length > 0 ? featureRows : [""];

    const handleFeatureChange = (index: number, value: string) => {
        const next = [...rows];
        next[index] = value.slice(0, FEATURE_MAX_LENGTH);
        onFeatureRowsChange(next);
    };

    const handleFeatureKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const next = [...rows];
            next.splice(index + 1, 0, "");
            onFeatureRowsChange(next);
            requestAnimationFrame(() => featureRefs.current[index + 1]?.focus());
        } else if (e.key === "Backspace" && rows[index] === "" && rows.length > 1) {
            e.preventDefault();
            const next = rows.filter((_, i) => i !== index);
            onFeatureRowsChange(next);
            requestAnimationFrame(() => featureRefs.current[Math.max(0, index - 1)]?.focus());
        }
    };

    const handleFeaturePaste = (e: React.ClipboardEvent<HTMLInputElement>, index: number) => {
        const text = e.clipboardData.getData("text");
        if (!text.includes("\n")) return;
        e.preventDefault();
        const parsed = parseFeaturesText(text);
        if (parsed.length === 0) return;
        const next = [...rows];
        next.splice(index, 1, ...parsed);
        onFeatureRowsChange(next);
    };

    const reorderFeature = (from: number, to: number) => {
        if (from === to) return;
        const next = [...rows];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        onFeatureRowsChange(next);
    };

    const reorderSpec = (from: number, to: number) => {
        if (from === to) return;
        const next = [...specRows];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        onSpecRowsChange(next);
    };

    const handleApplyPasteSpecs = () => {
        const parsed = parseSpecsText(pasteText);
        if (parsed.length > 0) {
            const nonEmptyExisting = specRows.filter((r) => r.label.trim() || r.value.trim());
            onSpecRowsChange([...nonEmptyExisting, ...parsed]);
        }
        setPasteText("");
        setPasteModalOpen(false);
    };

    return (
        <>
            {/* Key Features */}
            <div className="col-span-2 space-y-2">
                <label className="text-sm font-medium block">Key Features</label>
                <p className="text-xs text-muted-foreground">
                    Short selling points. Each one shows as a bullet on the product page.
                </p>

                <div className="space-y-2">
                    {rows.map((feat, idx) => (
                        <div
                            key={idx}
                            draggable
                            onDragStart={() => setDragFeatureIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                                if (dragFeatureIdx !== null) reorderFeature(dragFeatureIdx, idx);
                                setDragFeatureIdx(null);
                            }}
                            className="flex items-center gap-2"
                        >
                            <span
                                className="cursor-grab text-muted-foreground hover:text-foreground p-1 flex-shrink-0"
                                title="Drag to reorder"
                            >
                                <GripVertical className="w-4 h-4" />
                            </span>
                            <Input
                                ref={(el) => { featureRefs.current[idx] = el; }}
                                value={feat}
                                maxLength={FEATURE_MAX_LENGTH}
                                spellCheck={false}
                                placeholder="e.g. High torque Euro III engine"
                                onChange={(e) => handleFeatureChange(idx, e.target.value)}
                                onKeyDown={(e) => handleFeatureKeyDown(e, idx)}
                                onPaste={(e) => handleFeaturePaste(e, idx)}
                                className="flex-1 h-10"
                            />
                            <button
                                type="button"
                                aria-label="Remove feature"
                                onClick={() => {
                                    if (rows.length === 1) {
                                        onFeatureRowsChange([""]);
                                    } else {
                                        onFeatureRowsChange(rows.filter((_, i) => i !== idx));
                                    }
                                }}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-rose-600 flex-shrink-0"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        const next = [...rows, ""];
                        onFeatureRowsChange(next);
                        requestAnimationFrame(() => featureRefs.current[next.length - 1]?.focus());
                    }}
                    className="min-h-[38px]"
                >
                    <Plus className="w-4 h-4 mr-1.5" /> Add feature
                </Button>
            </div>

            {/* Specifications */}
            <div className="col-span-2 space-y-2 pt-2">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <label className="text-sm font-medium block">Specifications</label>
                        <p className="text-xs text-muted-foreground">
                            Add label and value pairs. They show in the specifications table.
                        </p>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPasteModalOpen(true)}
                        className="text-xs text-primary flex-shrink-0"
                    >
                        <ClipboardPaste className="w-3.5 h-3.5 mr-1.5" /> Paste specs
                    </Button>
                </div>

                <datalist id="common-spec-labels">
                    {COMMON_SPEC_LABELS.map((label) => (
                        <option key={label} value={label} />
                    ))}
                </datalist>

                <div className="space-y-2">
                    {specRows.map((row, idx) => (
                        <div
                            key={row.id}
                            draggable
                            onDragStart={() => setDragSpecIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                                if (dragSpecIdx !== null) reorderSpec(dragSpecIdx, idx);
                                setDragSpecIdx(null);
                            }}
                            className={`rounded-lg border p-2.5 sm:p-2 ${
                                row.error ? "border-rose-500 bg-rose-500/5" : "border-border bg-card"
                            }`}
                        >
                            <div className="flex items-start sm:items-center gap-2">
                                <span
                                    className="cursor-grab text-muted-foreground hover:text-foreground p-1 mt-2 sm:mt-0 flex-shrink-0"
                                    title="Drag to reorder"
                                >
                                    <GripVertical className="w-4 h-4" />
                                </span>

                                <div className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
                                    <Input
                                        list="common-spec-labels"
                                        spellCheck={false}
                                        value={row.label}
                                        placeholder="Label (e.g. Engine)"
                                        onChange={(e) => {
                                            const next = [...specRows];
                                            next[idx] = {
                                                ...row,
                                                label: e.target.value,
                                                error: undefined,
                                            };
                                            onSpecRowsChange(next);
                                        }}
                                        className="w-full sm:w-[35%] h-10"
                                    />
                                    <Input
                                        spellCheck={false}
                                        value={row.value}
                                        placeholder="Value (e.g. 375 HP Yuchai)"
                                        onChange={(e) => {
                                            const next = [...specRows];
                                            next[idx] = {
                                                ...row,
                                                value: e.target.value,
                                                error: !row.label.trim() && e.target.value.trim() ? row.error : undefined,
                                            };
                                            onSpecRowsChange(next);
                                        }}
                                        className="w-full sm:w-[65%] h-10"
                                    />
                                </div>

                                <button
                                    type="button"
                                    aria-label="Remove specification"
                                    onClick={() => {
                                        if (specRows.length === 1) {
                                            onSpecRowsChange([{ id: nextRowId("spec"), label: "", value: "" }]);
                                        } else {
                                            onSpecRowsChange(specRows.filter((_, i) => i !== idx));
                                        }
                                    }}
                                    className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-rose-600 flex-shrink-0"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                            {row.error && (
                                <p className="text-xs text-rose-600 mt-1.5 pl-7">{row.error}</p>
                            )}
                        </div>
                    ))}
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        onSpecRowsChange([
                            ...specRows,
                            { id: nextRowId("spec"), label: "", value: "" },
                        ])
                    }
                    className="min-h-[38px]"
                >
                    <Plus className="w-4 h-4 mr-1.5" /> Add specification
                </Button>
            </div>

            {/* Paste Specs Modal */}
            <Dialog open={pasteModalOpen} onOpenChange={setPasteModalOpen}>
                <DialogContent className="max-w-[480px] p-6 space-y-4">
                    <DialogHeader>
                        <DialogTitle className="font-display text-lg font-bold">
                            Paste specifications
                        </DialogTitle>
                    </DialogHeader>
                    <p className="text-xs text-muted-foreground">
                        Paste lines in <code className="bg-muted px-1 rounded">Label: Value</code> format. They will be added as rows.
                    </p>
                    <textarea
                        className="w-full min-h-[140px] rounded-md border border-border bg-card px-3 py-2 text-sm font-mono"
                        placeholder={"Engine: 375 HP Yuchai\nFuel tank: 600 L"}
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                    />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setPasteModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="button" className="bg-primary hover:bg-[hsl(var(--primary-hover))]" onClick={handleApplyPasteSpecs}>
                            Add rows
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
