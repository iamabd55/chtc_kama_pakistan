"use client";

import { useId, useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { getStorageUrl } from "@/lib/supabase/storage";

const MAX_BYTES = 8 * 1024 * 1024;

interface ImageUploadFieldProps {
    value: string;
    onChange: (value: string) => void;
    folder: "alnasirmotors/content" | "alnasirmotors/media";
    label?: string;
    id?: string;
}

const previewSrc = (value: string) =>
    !value ? "" : value.startsWith("/") || /^https?:\/\//i.test(value) ? value : getStorageUrl(value);

/** Text box, preview and Cloudinary upload (signed through /api/admin/cloudinary-sign). */
export default function ImageUploadField({ value, onChange, folder, label, id }: ImageUploadFieldProps) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const fileRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);

    const upload = async (file: File) => {
        if (!file.type.startsWith("image/")) {
            toast({ title: "Invalid file type", description: "Please choose an image file.", variant: "destructive" });
            return;
        }
        if (file.size > MAX_BYTES) {
            toast({ title: "File too large", description: "Images must be 8 MB or smaller.", variant: "destructive" });
            return;
        }
        setUploading(true);
        try {
            const signRes = await fetch("/api/admin/cloudinary-sign", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ folder, resourceType: "image" }),
            });
            if (!signRes.ok) throw new Error("Failed to get upload signature");
            const { signature, timestamp, api_key, cloud_name, folder: signedFolder } = await signRes.json();

            const form = new FormData();
            form.append("file", file);
            form.append("signature", signature);
            form.append("timestamp", String(timestamp));
            form.append("api_key", api_key);
            form.append("folder", signedFolder);
            const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud_name}/image/upload`, { method: "POST", body: form });
            if (!res.ok) throw new Error("Cloudinary upload failed");
            const result = await res.json();
            const url: string = result.secure_url;
            onChange(url.includes("/f_auto") || url.includes("/q_auto") ? url : url.replace("/upload/", "/upload/f_auto,q_auto/"));
            toast({ title: "Image uploaded" });
        } catch (err) {
            toast({
                title: "Upload failed",
                description: err instanceof Error ? err.message : "Could not upload image",
                variant: "destructive",
            });
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = "";
        }
    };

    const src = previewSrc(value);

    return (
        <div className="space-y-2">
            {label && (
                <label htmlFor={inputId} className="text-sm font-medium text-foreground">
                    {label}
                </label>
            )}
            <div className="flex items-start gap-3">
                <div className="flex h-16 w-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                    {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt="" className="h-full w-full object-contain" />
                    ) : (
                        <span className="text-[10px] text-muted-foreground">No image</span>
                    )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                    <Input
                        id={inputId}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder="/images/example.webp or https://..."
                    />
                    <Button type="button" size="sm" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
                        {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                        {uploading ? "Uploading..." : "Upload image"}
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        aria-label="Choose image file"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void upload(file);
                        }}
                    />
                </div>
            </div>
        </div>
    );
}
