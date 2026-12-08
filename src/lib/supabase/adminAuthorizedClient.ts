import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createServiceClient, type SupabaseClient } from "@supabase/supabase-js";

export type AdminRole = "super_admin" | "editor" | "sales" | "hr";

export type AdminAccess = {
    role: AdminRole;
    is_active: boolean;
} | null;

type ServerClient = Awaited<ReturnType<typeof createServerClient>>;
type ServerUser = NonNullable<
    Awaited<ReturnType<ServerClient["auth"]["getUser"]>>["data"]["user"]
>;

export type AuthorizedAdminClient =
    | { error: NextResponse }
    | {
          adminClient: SupabaseClient;
          profile: AdminAccess;
          user: ServerUser;
      };

/** Session user + service-role Supabase client after strict active-profile & role checks. */
export async function getAuthorizedAdminClient(options?: {
    requireSuperAdmin?: boolean;
    allowedRoles?: AdminRole[];
}): Promise<AuthorizedAdminClient> {
    const server = await createServerClient();
    const {
        data: { user },
    } = await server.auth.getUser();

    if (!user) {
        return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) {
        return {
            error: NextResponse.json(
                { error: "SUPABASE_SERVICE_ROLE_KEY is not configured" },
                { status: 500 }
            ),
        };
    }

    const adminClient = createServiceClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: profile, error: profileError } = await adminClient
        .from("admin_profiles")
        .select("role, is_active")
        .eq("user_id", user.id)
        .maybeSingle();

    if (profileError) {
        console.error("[admin-auth] admin_profiles lookup failed:", profileError.message);
        return {
            error: NextResponse.json(
                { error: `Unable to verify admin profile: ${profileError.message}` },
                { status: 500 }
            ),
        };
    }

    if (!profile || profile.is_active !== true) {
        return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }

    const role = profile.role as AdminRole;

    if (options?.requireSuperAdmin && role !== "super_admin") {
        return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }

    if (options?.allowedRoles && !options.allowedRoles.includes(role)) {
        return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }

    return {
        adminClient,
        profile: {
            role,
            is_active: profile.is_active,
        },
        user,
    };
}
