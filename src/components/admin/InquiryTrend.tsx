"use client";

import { useState } from "react";
import Link from "next/link";
import {
    BarChart,
    Bar,
    XAxis,
    Tooltip,
    ResponsiveContainer,
    Cell,
} from "recharts";

export default function InquiryTrend({ dates }: { dates: string[] }) {
    const [quarterly, setQuarterly] = useState(false);
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const now = new Date();
    const step = quarterly ? 3 : 1;
    const last = Math.floor(now.getMonth() / step) * step;

    const buckets = Array.from({ length: 12 / step }, (_, index) => {
        const start = new Date(now.getFullYear(), last - 12 + step * (index + 1), 1);
        const end = new Date(start.getFullYear(), start.getMonth() + step, 1);
        const count = dates.filter((date) => {
            const d = new Date(date);
            return d >= start && d < end;
        }).length;
        const label = quarterly
            ? `Q${1 + Math.floor(start.getMonth() / 3)}`
            : start.toLocaleDateString("en", { month: "short" });
        return { label, count };
    });

    const peak = Math.max(...buckets.map((bucket) => bucket.count), 0);
    const selectedBar = activeIndex ?? buckets.length - 1;

    return (
        <section className="rounded-xl border border-border bg-card p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-display text-xl font-bold text-foreground">
                        Inquiries over time
                    </h2>
                    <p className="text-[13px] text-muted-foreground mt-0.5">
                        Inquiries over the last {quarterly ? "four quarters" : "12 months"}
                    </p>
                </div>
                <div className="flex h-8 items-center rounded-md bg-muted p-1">
                    {["Monthly", "Quarterly"].map((label, i) => {
                        const pressed = quarterly === Boolean(i);
                        return (
                            <button
                                key={label}
                                type="button"
                                aria-pressed={pressed}
                                onClick={() => {
                                    setQuarterly(Boolean(i));
                                    setActiveIndex(null);
                                }}
                                className={`h-6 rounded px-2.5 text-[13px] font-medium transition-colors ${
                                    pressed
                                        ? "bg-accent text-accent-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {peak > 0 ? (
                <div className="mt-6 h-[220px] md:h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={buckets}
                            margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
                            onMouseLeave={() => setActiveIndex(null)}
                        >
                            <XAxis
                                dataKey="label"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                                dy={8}
                            />
                            <Tooltip
                                cursor={{ fill: "transparent" }}
                                content={({ active, payload }) => {
                                    if (!active || !payload?.length) return null;
                                    const item = payload[0].payload as { label: string; count: number };
                                    return (
                                        <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md">
                                            <p className="font-medium text-foreground">{item.label}</p>
                                            <p className="text-muted-foreground mt-0.5">
                                                <span className="font-display font-bold text-foreground tabular-nums">
                                                    {item.count}
                                                </span>{" "}
                                                {item.count === 1 ? "inquiry" : "inquiries"}
                                            </p>
                                        </div>
                                    );
                                }}
                            />
                            <Bar
                                dataKey="count"
                                radius={[8, 8, 0, 0]}
                                maxBarSize={44}
                                animationDuration={400}
                                onMouseEnter={(_, index) => setActiveIndex(index)}
                            >
                                {buckets.map((entry, index) => (
                                    <Cell
                                        key={`cell-${entry.label}-${index}`}
                                        fill={
                                            index === selectedBar
                                                ? "hsl(var(--primary))"
                                                : "hsl(var(--muted))"
                                        }
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <div className="mt-6 grid h-[220px] md:h-[280px] place-content-center gap-3 text-center">
                    <p className="text-xs text-muted-foreground">No data yet</p>
                    <Link href="/admin/inquiries" className="admin-action">
                        Review inquiries
                    </Link>
                </div>
            )}
        </section>
    );
}
