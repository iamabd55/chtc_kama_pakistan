import { sendViaResend } from "@/lib/notifications/resend";

type InquiryNotificationPayload = {
    source: "contact" | "quote" | "product" | "after-sales" | "news";
    inquiryType: string;
    fullName: string;
    phone: string;
    email: string | null;
    city: string;
    message: string | null;
    inquiryId?: string;
    inquiryReference?: string;
    inquiryStatus?: string;
    productName?: string | null;
    productSlug?: string | null;
};

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function cleanPlainMessage(message: string | null | undefined, productSlug?: string | null): string | null {
    if (!message) return null;

    const lines = message
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

    if (lines.length === 0) return null;

    const metadataPrefixes = [
        "Company:",
        "Request Type:",
        "Vehicle Category:",
        "Selected Product ID:",
        "Requested Product Slug:",
    ];

    const cleaned: string[] = [];
    for (const line of lines) {
        if (metadataPrefixes.some((prefix) => line.startsWith(prefix))) {
            continue;
        }
        if (/^Product:\s*/i.test(line)) {
            let rest = line.replace(/^Product:\s*/i, "").trim();
            if (productSlug && rest.toLowerCase().startsWith(productSlug.toLowerCase())) {
                rest = rest.slice(productSlug.length).trim();
            } else if (!rest.includes(" ")) {
                rest = "";
            }
            if (rest) cleaned.push(rest);
            continue;
        }
        cleaned.push(line);
    }

    return cleaned.length > 0 ? cleaned.join("\n") : null;
}

function toWhatsAppUrl(phone: string): string | null {
    const digits = phone.replace(/\D/g, "");
    if (!digits) return null;
    const normalized = digits.startsWith("0") ? `92${digits.slice(1)}` : digits;
    return `https://wa.me/${normalized}`;
}

const toHtml = (payload: InquiryNotificationPayload) => {
    const plainMessage = cleanPlainMessage(payload.message, payload.productSlug);
    const waUrl = toWhatsAppUrl(payload.phone);
    const adminUrl = payload.inquiryId
        ? `https://alnasirmotors.com/admin/inquiries?inquiryId=${encodeURIComponent(payload.inquiryId)}`
        : "https://alnasirmotors.com/admin/inquiries";

    return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,sans-serif">
  <div style="max-width:560px;margin:24px auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%);padding:24px;color:#ffffff">
      <p style="margin:0;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:rgba(255,255,255,0.65)">
        New ${escapeHtml(payload.inquiryType)} inquiry${payload.inquiryReference ? ` &middot; ${escapeHtml(payload.inquiryReference)}` : ""}
      </p>
      <h1 style="margin:6px 0 0;font-size:22px;font-weight:700;color:#ffffff">
        ${escapeHtml(payload.fullName)}
      </h1>
      <p style="margin:4px 0 0;font-size:14px;color:rgba(255,255,255,0.8)">
        ${escapeHtml(payload.city)}${payload.productName ? ` &middot; Interested in <strong style="color:#ffffff">${escapeHtml(payload.productName)}</strong>` : ""}
      </p>
    </div>

    <!-- Body -->
    <div style="padding:24px">
      <!-- Contact Details -->
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:0 0 20px">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#64748b">
          Customer Contact
        </p>
        <p style="margin:0 0 6px;font-size:14px;color:#0f172a">
          <strong>Phone:</strong>
          <a href="tel:${escapeHtml(payload.phone)}" style="color:#2563eb;text-decoration:none">${escapeHtml(payload.phone)}</a>
          ${waUrl ? ` &nbsp;|&nbsp; <a href="${waUrl}" style="color:#059669;text-decoration:none;font-weight:600">WhatsApp</a>` : ""}
        </p>
        <p style="margin:0 0 6px;font-size:14px;color:#0f172a">
          <strong>Email:</strong>
          ${payload.email ? `<a href="mailto:${escapeHtml(payload.email)}" style="color:#2563eb;text-decoration:none">${escapeHtml(payload.email)}</a>` : `<span style="color:#64748b">Not provided</span>`}
        </p>
        <p style="margin:0;font-size:14px;color:#0f172a">
          <strong>City:</strong> ${escapeHtml(payload.city)}
        </p>
      </div>

      <!-- Customer Message -->
      ${
          plainMessage
              ? `<div style="margin:0 0 20px">
                   <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#64748b">
                     Message
                   </p>
                   <div style="background:#f1f5f9;border-left:3px solid #4338ca;border-radius:6px;padding:14px 16px;color:#0f172a;font-size:15px;line-height:1.6">
                     ${escapeHtml(plainMessage).replace(/\r?\n/g, "<br>")}
                   </div>
                 </div>`
              : ""
      }

      <!-- Action Button -->
      <div style="margin:0 0 16px">
        <a href="${adminUrl}" style="display:inline-block;background:#4338ca;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:6px">
          Open in Admin Panel
        </a>
      </div>

      <!-- Meta -->
      <p style="margin:0;font-size:12px;color:#64748b">
        ${payload.inquiryReference ? `Reference: <strong>${escapeHtml(payload.inquiryReference)}</strong> &middot; ` : ""}Source: ${escapeHtml(payload.source)}
      </p>
    </div>
  </div>
</body>
</html>
`;
};

export async function sendInquiryNotification(payload: InquiryNotificationPayload) {
    const webhook = process.env.INQUIRY_WEBHOOK_URL;
    if (webhook) {
        try {
            await fetch(webhook, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...payload, createdAt: new Date().toISOString() }),
            });
        } catch {
            // Notification should not break user submission.
        }
    }

    const notificationTo = process.env.SALES_NOTIFICATION_EMAIL;
    const notificationFrom = process.env.NOTIFICATION_FROM_EMAIL || "inquiries@notifications.local";

    if (!notificationTo) {
        console.warn("[mail] SALES_NOTIFICATION_EMAIL is missing. Admin inquiry email not sent.");
        return;
    }

    const plainMessage = cleanPlainMessage(payload.message, payload.productSlug);

    try {
        await sendViaResend({
            from: notificationFrom,
            to: notificationTo,
            subject: `New ${payload.inquiryType} inquiry${payload.inquiryReference ? ` (#${payload.inquiryReference})` : ""}${payload.productName ? ` for ${payload.productName}` : ""} from ${payload.fullName}`,
            html: toHtml(payload),
            text: `${payload.inquiryType.toUpperCase()} INQUIRY\nName: ${payload.fullName}\nPhone: ${payload.phone}\nEmail: ${payload.email || "Not provided"}\nCity: ${payload.city}${payload.productName ? `\nProduct: ${payload.productName}` : ""}${plainMessage ? `\n\nMessage:\n${plainMessage}` : ""}${payload.inquiryReference ? `\n\nReference: ${payload.inquiryReference}` : ""}`,
        });
    } catch {
        // Notification should not break user submission.
    }
}
