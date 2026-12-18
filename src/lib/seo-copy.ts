/**
 * Search titles and descriptions for pages whose names alone match few searches.
 * Each title leads with what people type into Google, such as "kama van price in pakistan".
 * The root layout adds "| Al Nasir Motors Pakistan" to every title, so keep titles to about 45 characters.
 */
type SeoCopy = { title: string; description: string };

export const CATEGORY_SEO: Record<string, SeoCopy> = {
    vans: {
        title: "KAMA Van Price in Pakistan: SP7 & SP6",
        description:
            "KAMA vans in Pakistan from Al Nasir Motors: the 14-seater KAMA SP7 Van and the 11-seater KAMA SP6 Van for staff transport, schools and shuttles. Get the latest price.",
    },
    "light-truck": {
        title: "KAMA Light Truck Price in Pakistan: X63, M & K",
        description:
            "KAMA light trucks in Pakistan from Al Nasir Motors: the 2-ton KAMA X63 Truck, M Series and K Series for cargo, construction and fleet work. Get the latest price.",
    },
    "mini-truck": {
        title: "KAMA Mini Truck Price in Pakistan",
        description:
            "KAMA mini trucks in Pakistan from Al Nasir Motors: W, X, V and S Series for city delivery and last-mile logistics. Compare specs and get the latest price.",
    },
    "ev-truck": {
        title: "Electric Truck Price in Pakistan: KAMA EV",
        description:
            "Electric trucks in Pakistan from Al Nasir Motors: KAMA EW, EV, ES, EX and EM Series EV trucks for zero-emission delivery. Compare specs and get a price.",
    },
    "dumper-truck": {
        title: "KAMA Dumper Truck Price in Pakistan",
        description:
            "KAMA dumper trucks in Pakistan from Al Nasir Motors: GM3 and GM6 Series tippers for construction and municipal work. Get the latest price.",
    },
};

export const BRAND_SEO: Record<string, SeoCopy> = {
    kama: {
        title: "KAMA Price in Pakistan: Vans & Trucks",
        description:
            "Official KAMA vehicles in Pakistan from Al Nasir Motors: KAMA SP7 14-seater and SP6 11-seater vans, the X63 2-ton truck, mini trucks, light trucks, dumpers and electric trucks. Get the latest prices.",
    },
};
