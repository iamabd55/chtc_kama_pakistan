import { usePathname } from "next/navigation";

/**
 * Current path, with the home page always "/". Vercel names it "/index" when it rebuilds the
 * page in the background, which made the server render a different header from the browser.
 */
export function usePagePath() {
    const pathname = usePathname();
    return pathname === "/index" ? "/" : pathname;
}
