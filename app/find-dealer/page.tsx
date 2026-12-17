import { getDealers } from "@/lib/public-data";
import type { Dealer } from "@/lib/supabase/types";
import { getSiteContent } from "@/lib/supabase/siteContentServer";
import PageHero from "@/components/site/PageHero";
import DealerDirectory from "@/components/find-dealer/DealerDirectory";

export const revalidate = 120;

export default async function FindDealerPage() {
    const [data, { findDealer }] = await Promise.all([getDealers(), getSiteContent("pageHeaders")]);
    const dealers = data as Dealer[];

    return (
        <>
            <PageHero title={findDealer.title} text={findDealer.text} />
            <DealerDirectory dealers={dealers} />
        </>
    );
}
