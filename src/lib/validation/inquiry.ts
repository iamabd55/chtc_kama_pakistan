export const safeTrim = (value: FormDataEntryValue | null) =>
    typeof value === "string" ? value.trim() : "";

export const normalizePhone = (value: string) => {
    const digits = value.replace(/\D/g, "");

    // Support common Pakistani formats like +92XXXXXXXXXX or 0092XXXXXXXXXX.
    if (digits.startsWith("0092") && digits.length === 14) {
        return `0${digits.slice(4)}`;
    }

    if (digits.startsWith("92") && digits.length === 12) {
        return `0${digits.slice(2)}`;
    }

    return digits;
};

// Accept Pakistani mobile (03XXXXXXXXX = 11 digits) and
// landline numbers (0[1-9]XXXXXXXX[X] = 10-11 digits) after normalization.
// Rejects leading "00", repeated-digit junk (e.g. 0000000000, 03333333333),
// and trivial sequential numbers (e.g. 01234567890).
export const isValidLocalPhone = (value: string) => {
    const isMobile = /^03\d{9}$/.test(value);
    const isLandline = /^0[124-9]\d{8,9}$/.test(value);
    if (!isMobile && !isLandline) return false;

    // Require at least 3 distinct digits in the number
    if (new Set(value).size < 3) return false;

    // Reject 7+ identical consecutive digits
    if (/(\d)\1{6,}/.test(value)) return false;

    // Reject trivial ascending/descending sequences
    if ("01234567890123456789".includes(value) || "09876543210987654321".includes(value)) {
        return false;
    }

    return true;
};

export const isValidEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
