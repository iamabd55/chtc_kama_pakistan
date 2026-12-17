/** Ask the server to refresh cached public pages (call after admin saves that change site content). */
export async function revalidateSitePages(): Promise<void> {
    try {
        const res = await fetch("/api/admin/revalidate/site", {
            method: "POST",
            credentials: "include",
            keepalive: true,
        });
        if (!res.ok) {
            console.warn("Site revalidation failed:", res.status);
        }
    } catch (err) {
        console.warn("Site revalidation failed:", err);
    }
}
