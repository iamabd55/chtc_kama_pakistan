import Image from "next/image";
import type { Person } from "@/lib/leadership";

const initials = (name: string) =>
    name
        .split(/\s+/)
        .filter((part) => /^\p{L}/u.test(part))
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();

export function TeamGrid({ people, title, showBio = true, leadPhotoId }: { people: Person[]; title: string; showBio?: boolean; leadPhotoId?: Person["id"] }) {
    const compact = people.every((person) => !person.photo);
    const sideTitle = title && people.length === 4 && people.every((person) => person.photo);
    return (
        <div className={sideTitle ? "grid gap-5 xl:grid-cols-[1fr_4fr] xl:gap-8" : "space-y-5"}>
            {title && <h2 data-words className="display title-lg">{title}</h2>}
            <div
                data-rise
                className={compact
                    ? "grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3"
                    : `grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6 md:grid-cols-4 ${sideTitle ? "" : "xl:grid-cols-5"}`}
            >
                {people.map((person) => (
                    <article key={person.id} className={person.photo ? "min-w-0 max-w-60" : `flex min-w-0 items-start gap-3 ${compact ? "" : "flex-col"}`}>
                        {person.photo ? (
                            <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-[8px] bg-tint">
                                <Image
                                    src={person.photo}
                                    alt={person.name}
                                    fill
                                    sizes="(max-width: 639px) min(44vw, 240px), (max-width: 767px) 30vw, min(22vw, 240px)"
                                    className="object-cover object-top"
                                    loading={person.id === leadPhotoId ? "eager" : "lazy"}
                                    fetchPriority={person.id === leadPhotoId ? "high" : undefined}
                                />
                            </div>
                        ) : (
                            <span aria-hidden="true" className="title-sm grid size-11 shrink-0 place-items-center rounded-[4px] bg-kama-blue-light text-primary">
                                {initials(person.name)}
                            </span>
                        )}
                        <div className="min-w-0 wrap-anywhere">
                            <h3 className="title-sm">{person.name}</h3>
                            {person.role && <p className="mt-1 text-sm font-semibold text-primary">{person.role}</p>}
                            {showBio && person.bio && <p className="mt-2 text-[0.9375rem] leading-normal text-muted-foreground">{person.bio}</p>}
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}
