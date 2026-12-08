import { NextResponse } from "next/server";
import { getAuthorizedAdminClient } from "@/lib/supabase/adminAuthorizedClient";
import { sendAdminInquiryReply } from "@/lib/notifications/customerConfirmation";

function extractPlainInquiryMessage(
    message: string | null | undefined,
    productSlug?: string | null
): string | null {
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

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const auth = await getAuthorizedAdminClient({ allowedRoles: ["super_admin", "sales", "editor"] });
    if ("error" in auth) return auth.error;

    const { id } = await params;
    const { adminClient: supabase } = auth;

    const body = await request.json().catch(() => ({}));
    const replyMessage = typeof body?.message === "string" ? body.message.trim() : "";

    if (!replyMessage) {
        return NextResponse.json({ error: "Reply message is required" }, { status: 400 });
    }

    const { data: inquiry, error: fetchError } = await supabase
        .from("inquiries")
        .select("id, public_ref, full_name, email, inquiry_type, message, created_at, status, product:products(name, slug)")
        .eq("id", id)
        .maybeSingle();

    if (fetchError || !inquiry) {
        return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    if (!inquiry.email) {
        return NextResponse.json({ error: "This inquiry has no email address" }, { status: 400 });
    }

    const productRel = inquiry.product as
        | { name?: string; slug?: string }
        | { name?: string; slug?: string }[]
        | null;
    const productObj = Array.isArray(productRel) ? productRel[0] : productRel;
    const productName = productObj?.name ?? null;
    const productSlug = productObj?.slug ?? null;
    const originalMessage = extractPlainInquiryMessage(inquiry.message, productSlug);

    try {
        await sendAdminInquiryReply({
            customerName: inquiry.full_name,
            customerEmail: inquiry.email,
            inquiryId: inquiry.id,
            inquiryReference: inquiry.public_ref || undefined,
            inquiryType: inquiry.inquiry_type,
            productName,
            originalMessage,
            submittedAt: inquiry.created_at,
            replyMessage,
        });
    } catch (err) {
        return NextResponse.json(
            { error: err instanceof Error ? err.message : "Failed to send email" },
            { status: 502 }
        );
    }

    const { data: updated, error: updateError } = await supabase
        .from("inquiries")
        .update({
            status: "converted",
            updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .single();

    if (updateError || !updated) {
        return NextResponse.json(
            { error: updateError?.message || "Email sent, but failed to update status" },
            { status: 500 }
        );
    }

    return NextResponse.json({ ok: true, inquiry: updated });
}
