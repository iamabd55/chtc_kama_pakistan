/** Placeholder for pages built per request. Fills the screen so the footer never shows and then jumps. */
export default function PageLoading() {
    return (
        <div aria-busy="true" aria-label="Loading" className="min-h-svh">
            <div className="bg-tint">
                <div className="container space-y-4 py-10 md:py-14">
                    <div className="skeleton h-12 w-72 max-w-full" />
                    <div className="skeleton h-5 w-[min(36rem,90%)]" />
                </div>
            </div>
            <div className="container section-sm">
                <div className="grid gap-6 md:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="space-y-3">
                            <div className="skeleton aspect-video max-h-56 w-full" />
                            <div className="skeleton h-5 w-3/4" />
                            <div className="skeleton h-4 w-full" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
