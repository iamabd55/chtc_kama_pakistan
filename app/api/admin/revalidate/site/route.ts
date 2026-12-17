import { expireSite } from "@/lib/public-cache";
import { NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/supabase/adminAuthorizedClient";

/** Purge every cached public page after a direct admin save. */
export async function POST() {
    const authorized = await getAuthorizedAdminClient({ allowedRoles: ["super_admin", "editor"] });
    if ("error" in authorized) return authorized.error;

    expireSite();

    return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}
