import type { LucideIcon } from "lucide-react";
import Link from "next/link";

const tones = {
    blue: "bg-indigo-100 text-indigo-700",
    green: "bg-green-100 text-green-700",
    gold: "bg-amber-100 text-amber-700",
};

interface Props {
    title: string;
    value: number | string;
    icon: LucideIcon;
    href: string;
    color: keyof typeof tones;
}

export default function StatsCard({ title, value, icon: Icon, href, color }: Props) {
    return (
        <Link href={href} className="admin-stat transition duration-200">
            <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${tones[color]}`}><Icon size={20} /></span>
            <p className="admin-overline mt-4 text-muted-foreground">{title}</p>
            <p className="mt-1 font-display text-4xl font-bold tabular-nums">{value}</p>
        </Link>
    );
}
