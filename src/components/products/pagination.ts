export const ITEMS_PER_PAGE = 9;

/** First, last and the pages around the current one; null marks a gap. */
export function pageButtons(current: number, total: number): (number | null)[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const from = Math.max(2, Math.min(current - 1, total - 3));
    const to = Math.min(total - 1, Math.max(current + 1, 4));
    const middle = Array.from({ length: to - from + 1 }, (_, i) => from + i);
    return [1, ...(from > 2 ? [null] : []), ...middle, ...(to < total - 1 ? [null] : []), total];
}
