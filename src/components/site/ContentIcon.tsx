import {
    Activity, Ambulance, Award, Bus, Calendar, Factory, Flame, Globe, Headphones, Heart, Leaf,
    MapPin, Phone, Settings, ShieldCheck, Truck, Users, Wrench, Zap, type SiteIcon,
} from "@/components/site/icons";
import type { ICON_NAMES } from "@/lib/siteContent";

const ICONS: Record<(typeof ICON_NAMES)[number], SiteIcon> = {
    truck: Truck, bus: Bus, zap: Zap, wrench: Wrench, shield: ShieldCheck, calendar: Calendar, phone: Phone,
    headphones: Headphones, leaf: Leaf, "map-pin": MapPin, award: Award, factory: Factory, globe: Globe,
    ambulance: Ambulance, flame: Flame, heart: Heart, settings: Settings, activity: Activity, users: Users,
};

/** Icon chosen by name in Admin > Page Content. */
export default function ContentIcon({ name, className }: { name: string; className?: string }) {
    const Icon = ICONS[name as keyof typeof ICONS] ?? Truck;
    return <Icon className={className} aria-hidden="true" />;
}
