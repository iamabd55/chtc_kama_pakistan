"use client";

import dynamic from "next/dynamic";
import AdminLayout from "@/components/admin/AdminLayout";

const AnalyticsContent = dynamic(() => import("@/components/admin/AnalyticsContent"), {
    ssr: false,
    loading: () => (
        <AdminLayout
            title="Analytics"
            subtitle="Inquiry trends, conversion funnel, and regional demand."
            useContentCard={false}
        >
            <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-[148px] rounded-xl admin-skeleton" />
                    ))}
                </div>
                <div className="h-80 rounded-xl admin-skeleton" />
            </div>
        </AdminLayout>
    ),
});

export default function AnalyticsPage() {
    return <AnalyticsContent />;
}
