#!/usr/bin/env node
/**
 * One-off migration script to replace em dashes (U+2014) and en dashes (U+2013)
 * with plain hyphens (-) in Supabase tables: products, news_posts, career_posts.
 *
 * Dry-run by default. Pass --apply to write changes after taking a backup.
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
    const envPath = path.resolve(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) return;
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let val = trimmed.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
        }
        if (!(key in process.env)) process.env[key] = val;
    }
}

loadEnv();

const apply = process.argv.includes("--apply");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    process.exit(1);
}

const supabase = createClient(url, serviceKey);
const hasDash = (s) => typeof s === "string" && /[\u2014\u2013]/.test(s);
const cleanDash = (s) => (typeof s === "string" ? s.replace(/[\u2014\u2013]/g, "-") : s);

async function processTable(table, textCols, arrayCols = [], jsonCols = []) {
    const { data, error } = await supabase.from(table).select("*");
    if (error) {
        console.error(`Error reading ${table}:`, error.message);
        return;
    }

    const colCounts = {};
    const updates = [];

    for (const row of data || []) {
        const patch = {};
        for (const col of textCols) {
            if (hasDash(row[col])) {
                patch[col] = cleanDash(row[col]);
                colCounts[col] = (colCounts[col] || 0) + 1;
            }
        }
        for (const col of arrayCols) {
            if (Array.isArray(row[col]) && row[col].some((v) => hasDash(v))) {
                patch[col] = row[col].map((v) => cleanDash(v));
                colCounts[col] = (colCounts[col] || 0) + 1;
            }
        }
        for (const col of jsonCols) {
            if (row[col] && typeof row[col] === "object") {
                const raw = JSON.stringify(row[col]);
                if (/[\u2014\u2013]/.test(raw)) {
                    const next = {};
                    for (const [k, v] of Object.entries(row[col])) {
                        next[cleanDash(k)] = typeof v === "string" ? cleanDash(v) : v;
                    }
                    patch[col] = next;
                    colCounts[col] = (colCounts[col] || 0) + 1;
                }
            }
        }
        if (Object.keys(patch).length > 0) {
            updates.push({ id: row.id, patch });
        }
    }

    console.log(`\nTable: ${table} (${updates.length} rows would change)`);
    for (const [col, count] of Object.entries(colCounts)) {
        console.log(`  - ${col}: ${count} row(s)`);
    }

    if (apply && updates.length > 0) {
        for (const { id, patch } of updates) {
            const { error: upErr } = await supabase.from(table).update(patch).eq("id", id);
            if (upErr) {
                console.error(`  Failed updating ${table} id=${id}:`, upErr.message);
            }
        }
        console.log(`  Applied ${updates.length} update(s) to ${table}.`);
    }
}

console.log(apply ? "MODE: APPLY" : "MODE: DRY RUN (pass --apply to write changes)");
await processTable(
    "products",
    ["name", "short_description", "meta_title", "meta_desc"],
    ["features"],
    ["specs"]
);
await processTable(
    "news_posts",
    ["title", "excerpt", "content", "meta_title", "meta_desc"],
    ["tags"]
);
await processTable(
    "career_posts",
    ["title", "department", "location", "description", "salary_range"],
    ["requirements", "responsibilities"]
);
