import { expireSite } from "@/lib/public-cache";
import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/supabase/adminAuthorizedClient";
import { DEFAULT_SITE_CONTENT, isSiteContentKey, mergeContent } from "@/lib/siteContent";
import { findUnsafeLinkField, sanitizeDashesDeep } from "@/lib/validation/siteLinks";

const MAX_BYTES = 200 * 1024;
const MIGRATION_MESSAGE =
    "The site_content table does not exist yet. Run supabase/migrations/20261217_site_content.sql in the Supabase SQL editor, then try again.";

const isMissingTable = (error: { code?: string } | null) => error?.code === "PGRST205" || error?.code === "42P01";

export async function GET() {
    const access = await getAuthorizedAdminClient({ allowedRoles: ["super_admin", "editor"] });
    if ("error" in access) return access.error;

    const { data, error } = await access.adminClient.from("site_content").select("key, value, updated_at");
    if (error) {
        if (isMissingTable(error)) return NextResponse.json({ ok: true, tableMissing: true, rows: [] });
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, tableMissing: false, rows: data ?? [] });
}

export async function PUT(req: NextRequest) {
    const access = await getAuthorizedAdminClient({ allowedRoles: ["super_admin", "editor"] });
    if ("error" in access) return access.error;

    const body = await req.json().catch(() => null);
    const key: unknown = body?.key;
    if (!isSiteContentKey(key)) {
        return NextResponse.json({ error: "Unknown content section" }, { status: 400 });
    }

    const value = sanitizeDashesDeep(mergeContent(DEFAULT_SITE_CONTENT[key], body?.value));
    if (JSON.stringify(value).length > MAX_BYTES) {
        return NextResponse.json({ error: "Content is too large (limit about 200 KB)" }, { status: 400 });
    }
    const badField = findUnsafeLinkField(value);
    if (badField) {
        return NextResponse.json(
            { error: `The field "${badField}" must be empty, start with a single "/", or be an http(s) link` },
            { status: 400 }
        );
    }

    const { error } = await access.adminClient
        .from("site_content")
        .upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) {
        if (isMissingTable(error)) return NextResponse.json({ error: MIGRATION_MESSAGE, tableMissing: true }, { status: 409 });
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    expireSite();
    return NextResponse.json({ ok: true, value });
}

export async function DELETE(req: NextRequest) {
    const access = await getAuthorizedAdminClient({ allowedRoles: ["super_admin", "editor"] });
    if ("error" in access) return access.error;

    const key = req.nextUrl.searchParams.get("key");
    if (!isSiteContentKey(key)) {
        return NextResponse.json({ error: "Unknown content section" }, { status: 400 });
    }

    const { error } = await access.adminClient.from("site_content").delete().eq("key", key);
    if (error) {
        if (isMissingTable(error)) return NextResponse.json({ error: MIGRATION_MESSAGE, tableMissing: true }, { status: 409 });
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    expireSite();
    return NextResponse.json({ ok: true });
}
