const KARACHI_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" });

/** Calendar day (YYYY-MM-DD) in Pakistan time. */
export const karachiDay = (value: string | Date) => KARACHI_DAY.format(typeof value === "string" ? new Date(value) : value);

/** The deadline day itself still counts as open. Dates only, no clock times. */
export function isClosed(deadline: string, now: Date = new Date()): boolean {
    if (Number.isNaN(new Date(deadline).getTime())) return false;
    return karachiDay(deadline) < karachiDay(now);
}

export const formatDeadline = (deadline: string) =>
    Number.isNaN(new Date(deadline).getTime())
        ? deadline
        : new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" }).format(new Date(deadline));
