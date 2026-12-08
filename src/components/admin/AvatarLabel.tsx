import { cn } from "@/lib/utils";

interface AvatarLabelProps {
    name: string;
    subtitle?: string | null;
    size?: "sm" | "md";
    className?: string;
}

const AvatarLabel = ({ name, subtitle, size = "md", className }: AvatarLabelProps) => {
    const initials = name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    const tones = ["bg-indigo-100 text-indigo-800", "bg-green-100 text-green-800", "bg-amber-100 text-amber-800"];
    const tint = Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length;

    return (
        <div className={cn("flex items-center gap-3 min-w-0", className)}>
            <div
                className={cn(
                    "shrink-0 rounded-full flex items-center justify-center font-medium",
                    tones[tint],
                    size === "sm" ? "h-7 w-7 text-[10px]" : "h-10 w-10 text-xs"
                )}
            >
                {initials}
            </div>
            <div className="min-w-0">
                <p className={cn("font-medium truncate text-foreground", size === "sm" ? "text-xs" : "text-sm")}>
                    {name}
                </p>
                {subtitle && (
                    <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
                )}
            </div>
        </div>
    );
};

export default AvatarLabel;
