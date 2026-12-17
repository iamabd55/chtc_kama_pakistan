import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2 } from "@/components/site/icons";

/** Result message for forms. Told apart by icon and wording, not by colour alone. */
export default function FormStatus({ kind, title, children }: { kind: "success" | "error"; title: string; children?: ReactNode }) {
    const success = kind === "success";
    const Icon = success ? CheckCircle2 : AlertTriangle;
    return (
        <div
            role={success ? "status" : "alert"}
            className={`flex gap-3 rounded-[4px] border p-4 text-[0.9375rem] ${
                success ? "border-primary bg-tint" : "border-kama-gold bg-kama-gold-light"
            }`}
        >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${success ? "text-primary" : "text-kama-gold"}`} aria-hidden="true" />
            <div className="min-w-0 space-y-2">
                <p className="font-semibold">{title}</p>
                {children}
            </div>
        </div>
    );
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
    return (
        <p id={id} className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-kama-gold" aria-hidden="true" />
            {children}
        </p>
    );
}
