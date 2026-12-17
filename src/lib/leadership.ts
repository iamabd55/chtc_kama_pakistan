import { publicCache } from "@/lib/public-cache";
import { createPublicServerClient } from "@/lib/supabase/publicServer";
import { getStorageUrl } from "@/lib/supabase/storage";
import type { ClientLogo, TeamMember } from "@/lib/supabase/types";

export type Person = Pick<TeamMember, "id" | "name" | "role" | "bio"> & { photo: string | null; team: string };

/** Photos saved as "/images/x.png" ship in this repo as .webp; everything else is in storage. */
const photoUrl = (value: string | null) => {
    if (!value) return null;
    return value.startsWith("/") ? value.replace(/\.(png|jpe?g)$/i, ".webp") : getStorageUrl(value);
};

/** Active people from Admin > Team, grouped order preserved. */
export async function fetchTeam(teamSlug?: string): Promise<Person[]> {
    const { data } = await createPublicServerClient()
        .from("team_members")
        .select("id, name, role, bio, photo_url, team:teams(name, slug, display_order)")
        .eq("is_active", true)
        .order("display_order");

    const rows = (data ?? []).map((row) => {
        const team = (Array.isArray(row.team) ? row.team[0] : row.team) as { name: string; slug: string; display_order: number } | null;
        return { id: row.id, name: row.name, role: row.role, bio: row.bio, photo: photoUrl(row.photo_url), team };
    });

    return rows
        .filter((row) => !teamSlug || row.team?.slug === teamSlug)
        .sort((a, b) => {
            // Leadership always opens the page, then teams in their own order.
            const rank = (slug?: string) => (slug === "leadership" ? 0 : 1);
            return rank(a.team?.slug) - rank(b.team?.slug) || (a.team?.display_order ?? 0) - (b.team?.display_order ?? 0);
        })
        .map(({ team, ...row }) => ({ ...row, team: team?.name ?? "" }));
}

/** Shown until the first logo is added in Admin > Media. */
const STARTER_CLIENTS: Pick<ClientLogo, "id" | "name" | "logo_url" | "website_url">[] = [
    ["NADRA", "nadra_logo.webp"],
    ["Punjab Police", "punjab-police-logo-png.webp"],
    ["HBL", "HBL-Device-Logo-sponsorship.webp"],
    ["Orient", "orient-logo.svg"],
    ["Changan Auto", "CHANGAN AUTO LOGO (2).webp"],
    ["Forland", "forland-seeklogo.webp"],
    ["Aleem Dar", "Aleem-Dar-logo-1.webp"],
].map(([name, file]) => ({ id: name, name, logo_url: `/images/al-bcf/${file}`, website_url: null }));

const readClients = publicCache("client-logos", async () => {
    const { data } = await createPublicServerClient()
        .from("client_logos")
        .select("id, name, logo_url, website_url")
        .eq("is_active", true)
        .order("display_order").throwOnError();
    return data;
});

export async function fetchClients() {
    const data = await readClients().catch(() => null);
    const rows = data && data.length > 0 ? data : STARTER_CLIENTS;
    return rows.map((row) => ({ ...row, logo: row.logo_url.startsWith("/") ? row.logo_url : getStorageUrl(row.logo_url) }));
}
