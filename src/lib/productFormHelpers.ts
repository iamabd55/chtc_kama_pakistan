const sanitizeDashes = (value: string): string => value.replace(/[\u2014\u2013]/g, "-");

export const FEATURE_MAX_LENGTH = 200;

export interface SpecRow {
    id: string;
    label: string;
    value: string;
    error?: string;
}

export const COMMON_SPEC_LABELS = [
    "Model",
    "Engine",
    "Power",
    "Tyre",
    "Clutch",
    "Gearbox",
    "A/C",
    "Floor",
    "Paint",
    "Fuel tank",
    "Seats",
    "Wheelbase",
    "Length",
] as const;

let rowCounter = 0;
export function nextRowId(prefix = "row"): string {
    rowCounter += 1;
    return `${prefix}-${rowCounter}`;
}

export function parseFeaturesText(text: string): string[] {
    return text
        .split(/\r?\n/)
        .map((line) => sanitizeDashes(line.trim()).slice(0, FEATURE_MAX_LENGTH))
        .filter(Boolean);
}

export function normalizeFeatureRows(rows: string[]): string[] {
    return rows
        .map((row) => sanitizeDashes(row.trim()).slice(0, FEATURE_MAX_LENGTH))
        .filter(Boolean);
}

export function specsRecordToRows(specs?: Record<string, string | number> | null): SpecRow[] {
    if (!specs || typeof specs !== "object") return [];
    return Object.entries(specs).map(([key, val]) => ({
        id: nextRowId("spec"),
        label: key.replace(/_/g, " "),
        value: val == null ? "" : String(val),
    }));
}

/**
 * Parses "Label: Value" lines into SpecRow items.
 * Splits at the first ": " (or ":") only so colons inside values remain intact.
 * Lines without a colon become a row with an empty label and an inline error.
 */
export function parseSpecsText(text: string): SpecRow[] {
    const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

    return lines.map((line) => {
        const colonSpaceIdx = line.indexOf(": ");
        const colonIdx = colonSpaceIdx !== -1 ? colonSpaceIdx : line.indexOf(":");
        if (colonIdx === -1) {
            return {
                id: nextRowId("spec"),
                label: "",
                value: sanitizeDashes(line),
                error: "Label is required (missing ':')",
            };
        }
        const label = sanitizeDashes(line.slice(0, colonIdx).trim());
        const offset = colonSpaceIdx !== -1 ? 2 : 1;
        const value = sanitizeDashes(line.slice(colonIdx + offset).trim());
        return {
            id: nextRowId("spec"),
            label,
            value,
            error: !label && value ? "Label is required" : undefined,
        };
    });
}

export function serializeSpecRowsToText(rows: SpecRow[]): string {
    return rows
        .filter((r) => r.label.trim() || r.value.trim())
        .map((r) => `${sanitizeDashes(r.label.trim())}: ${sanitizeDashes(r.value.trim())}`)
        .join("\n");
}

export function serializeSpecRowsToRecord(rows: SpecRow[]): {
    specs: Record<string, string>;
    hasError: boolean;
    validatedRows: SpecRow[];
} {
    let hasError = false;
    const specs: Record<string, string> = {};

    const validatedRows = rows.map((row) => {
        const label = sanitizeDashes(row.label.trim());
        const value = sanitizeDashes(row.value.trim());

        if (!label && !value) {
            return { ...row, error: undefined };
        }
        if (!label && value) {
            hasError = true;
            return { ...row, error: "Label is required" };
        }
        const key = label.replace(/\s+/g, "_").toLowerCase();
        specs[key] = value;
        return { ...row, error: undefined };
    });

    return { specs, hasError, validatedRows };
}
