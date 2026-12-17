import { expireSite } from "@/lib/public-cache";
import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/supabase/adminAuthorizedClient";
import { isMediaTable, parseMediaRow } from "@/lib/validation/media";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUTH = { allowedRoles: ["super_admin", "editor"] as ("super_admin" | "editor")[] };

export async function GET(req: NextRequest) {
    const access = await getAuthorizedAdminClient(AUTH);
    if ("error" in access) return access.error;

    const table = req.nextUrl.searchParams.get("table");
    if (!isMediaTable(table)) return NextResponse.json({ error: "Unknown table" }, { status: 400 });

    const { data, error } = await access.adminClient
        .from(table)
        .select("*")
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, rows: data ?? [] });
}

export async function POST(req: NextRequest) {
    const access = await getAuthorizedAdminClient(AUTH);
    if ("error" in access) return access.error;

    const body = await req.json().catch(() => null);
    if (!isMediaTable(body?.table)) return NextResponse.json({ error: "Unknown table" }, { status: 400 });

    const parsed = parseMediaRow(body.table, body.row, false);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const { data, error } = await access.adminClient.from(body.table).insert(parsed.data).select("*").single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    expireSite();
    return NextResponse.json({ ok: true, row: data });
}

export async function PATCH(req: NextRequest) {
    const access = await getAuthorizedAdminClient(AUTH);
    if ("error" in access) return access.error;

    const body = await req.json().catch(() => null);
    if (!isMediaTable(body?.table)) return NextResponse.json({ error: "Unknown table" }, { status: 400 });
    if (typeof body.id !== "string" || !UUID.test(body.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const parsed = parseMediaRow(body.table, body.row, true);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const { data, error } = await access.adminClient
        .from(body.table)
        .update({ ...parsed.data, updated_at: new Date().toISOString() })
        .eq("id", body.id)
        .select("*")
        .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    expireSite();
    return NextResponse.json({ ok: true, row: data });
}

export async function DELETE(req: NextRequest) {
    const access = await getAuthorizedAdminClient(AUTH);
    if ("error" in access) return access.error;

    const table = req.nextUrl.searchParams.get("table");
    const id = req.nextUrl.searchParams.get("id");
    if (!isMediaTable(table)) return NextResponse.json({ error: "Unknown table" }, { status: 400 });
    if (!id || !UUID.test(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

    const { error } = await access.adminClient.from(table).delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    expireSite();
    return NextResponse.json({ ok: true });
}
