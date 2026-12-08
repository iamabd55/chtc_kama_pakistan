export default function DashboardLoading() {
    return (
        <div className="admin-dark min-h-screen bg-background p-4 md:p-6 lg:p-8">
            <div className="mx-auto max-w-[1280px] space-y-6">
                <div className="space-y-2">
                    <div className="h-3 w-20 rounded admin-skeleton" />
                    <div className="h-10 w-64 rounded-lg admin-skeleton" />
                    <div className="h-5 w-56 rounded admin-skeleton" />
                </div>
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="h-[148px] rounded-xl admin-skeleton" />
                    ))}
                </div>
                <div className="h-28 rounded-xl admin-skeleton" />
                <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                    <div className="h-[340px] rounded-xl admin-skeleton" />
                    <div className="h-[340px] rounded-xl admin-skeleton" />
                </div>
            </div>
        </div>
    );
}
