"use client";

// "Free for builders": free tiers, credits and open-source finds, for anyone building with AI.
//   New             free tiers added to free-for-dev in the last two weeks (scripts/build-deals.mjs)
//   Always free     a hand-checked list (src/lib/data/deals.json); in the page HTML, so search can read it
//   Launches        popular free or open-source launches on Hacker News this week
//   In the news     newsroom stories announcing a free plan, credits or a price cut (only when there are some)
// The live lists refresh every morning (.github/workflows/news.yml, on the main branch). Each list is a
// big counter that doubles as its tab, and each find is a small tile: the provider's own icon, its
// name, two lines on what's free, and where it came from. No coupon codes and no affiliate links: every link goes to the provider.
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Globe } from "lucide-react";
import alwaysFree from "@/lib/data/deals.json";
import { useReducedMotion } from "@/lib/useReducedMotion";

interface FreeTier {
    name: string;
    url: string;
    line: string;
    category: string;
    via: string;
}
interface Launch {
    title: string;
    url: string;
    discussion: string;
    points: number;
    date: string;
}
interface NewsDeal {
    headline: string;
    url: string;
    source: string;
    date: string;
}
interface DealsData {
    generated_at: string;
    window_days: number;
    free_tiers: FreeTier[];
    hacker_news: Launch[];
    in_the_news: NewsDeal[];
    link_check: { checked_at: string; results: Record<string, string> } | null;
    /** provider domain -> whether it has a site icon (from the daily job); a missing entry means "try" */
    icons?: Record<string, boolean>;
}

type Tab = "new" | "always" | "launches" | "news";
const ALL = "All";
const PAGE = 8;
const NEW_ORDER = ["AI & ML", "APIs & data", "Cloud & hosting", "Databases & storage", "Dev tools", "Learning"];
const ALWAYS_ORDER = ["AI APIs", "Build & host", "Students", "Startups", "Learn"];

const host = (url: string) => {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return url;
    }
};
const shortDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));

/**
 * The provider's own site icon, so a tile looks like the product it links to. Icons come from
 * DuckDuckGo's icon service by domain and load lazily; a site without one gets a plain globe (the
 * daily job records which domains have none, so the page doesn't request those).
 * The tile behind it is light grey in both themes: most site icons are drawn for a light page, and
 * grey keeps the white ones visible.
 */
function SiteIcon({ href, known }: { href: string; known?: boolean }) {
    const [missing, setMissing] = useState(known === false);
    return (
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-fg/10 bg-neutral-200">
            {missing ? (
                <Globe className="h-4 w-4 text-neutral-400" />
            ) : (
                // eslint-disable-next-line @next/next/no-img-element -- tiny third-party icons; the static export serves images unoptimized
                <img src={`https://icons.duckduckgo.com/ip3/${host(href)}.ico`} alt="" width={20} height={20} loading="lazy" decoding="async" onError={() => setMissing(true)} className="h-5 w-5 object-contain" />
            )}
        </span>
    );
}

/** One find: the provider's icon, the name (linked to the provider), two lines on what's free, and a footer */
function Tile({ href, name, line, tag, foot, index, still, icon }: { href: string; name: string; line?: string; tag: string; foot?: React.ReactNode; index: number; still: boolean; icon?: boolean }) {
    return (
        <motion.li
            initial={still ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: still ? 0 : Math.min(index % PAGE, 8) * 0.035 }}
            className="group relative flex flex-col rounded-2xl border border-fg/10 bg-surface p-4 transition-[border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-ember/50 hover:shadow-[0_16px_40px_-24px_rgba(0,0,0,0.45)]">
            <div className="flex items-start gap-3">
                <SiteIcon href={href} known={icon} />
                <a href={href} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 font-medium leading-snug after:absolute after:inset-0 after:rounded-2xl after:content-['']">
                    <span className="line-clamp-2 break-words transition-colors group-hover:text-ember">{name}</span>
                </a>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ash transition-[color,transform] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ember" aria-hidden="true" />
            </div>
            {line && <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ash">{line}</p>}
            <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <span className="truncate rounded-full border border-fg/10 px-2 py-0.5 font-mono text-[10.5px] text-ash">{tag}</span>
                {foot && <span className="relative z-10 shrink-0 font-mono text-[10.5px] text-ash/80">{foot}</span>}
            </div>
        </motion.li>
    );
}

export default function FreeStuff() {
    const [data, setData] = useState<DealsData | null>(null);
    const [failed, setFailed] = useState(false);
    const [tab, setTab] = useState<Tab>("new");
    const [category, setCategory] = useState(ALL);
    const [shown, setShown] = useState(PAGE);
    const reduce = useReducedMotion();

    useEffect(() => {
        fetch("/deals-data.json")
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
            .then((json: DealsData) => setData(json))
            .catch(() => setFailed(true));
    }, []);

    // The daily link check hides anything that has stopped answering, until someone looks at it
    const always = useMemo(() => alwaysFree.filter((d) => !data?.link_check || (data.link_check.results[d.url] ?? "ok") === "ok"), [data]);
    const freeTiers = useMemo(() => data?.free_tiers ?? [], [data]);
    const launches = data?.hacker_news ?? [];
    const news = data?.in_the_news ?? [];

    // Without the live data (it failed to load), the hand-checked list is still worth showing
    const active: Tab = !data && tab !== "always" ? "always" : tab;

    const categories = useMemo(() => {
        const items = active === "new" ? freeTiers : active === "always" ? always : [];
        const order = active === "new" ? NEW_ORDER : ALWAYS_ORDER;
        const counts = new Map<string, number>();
        items.forEach((d) => counts.set(d.category, (counts.get(d.category) ?? 0) + 1));
        return order.filter((c) => counts.has(c)).map((c) => ({ name: c, count: counts.get(c)! }));
    }, [active, freeTiers, always]);

    const pick = (t: Tab) => {
        setTab(t);
        setCategory(ALL);
        setShown(PAGE);
    };

    const tabs: { id: Tab; label: string; count: number }[] = [
        { id: "new", label: "new this fortnight", count: freeTiers.length },
        { id: "always", label: "always free", count: always.length },
        { id: "launches", label: "launches this week", count: launches.length },
        { id: "news", label: "in the news", count: news.length },
    ];
    // A list with nothing in it today isn't shown (the news one is often empty)
    const visibleTabs = tabs.filter((t) => t.id === "always" || (data && t.count > 0));

    const tiles: { key: string; href: string; name: string; line?: string; tag: string; foot?: React.ReactNode }[] =
        active === "new"
            ? (category === ALL ? freeTiers : freeTiers.filter((d) => d.category === category)).map((d) => ({
                  key: d.url,
                  href: d.url,
                  name: d.name,
                  line: d.line,
                  tag: d.category,
                  foot: (
                      <a href={d.via} target="_blank" rel="noopener noreferrer" className="hover:text-ember">
                          via free-for-dev
                      </a>
                  ),
              }))
            : active === "always"
              ? (category === ALL ? always : always.filter((d) => d.category === category)).map((d) => ({
                    key: d.url,
                    href: d.url,
                    name: d.name,
                    line: d.what,
                    tag: d.for === "Everyone" ? d.category : `For ${d.for.toLowerCase()}`,
                    foot: `checked ${shortDate(d.checked)}`,
                }))
              : active === "launches"
                ? launches.map((l) => ({
                      key: l.url,
                      href: l.url,
                      name: l.title,
                      tag: host(l.url),
                      foot: (
                          <a href={l.discussion} target="_blank" rel="noopener noreferrer" className="hover:text-ember">
                              ▲ {l.points}
                          </a>
                      ),
                  }))
                : news.map((n) => ({ key: n.url, href: n.url, name: n.headline, tag: n.source, foot: shortDate(n.date) }));

    return (
        <section id="free" className="scroll-mt-16 bg-void pb-28 pt-8 text-ink" aria-labelledby="free-title">
            <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
                <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
                    <div className="lg:sticky lg:top-24 lg:self-start">
                        <p className="inline-flex items-center gap-2 rounded-full border border-fg/10 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ash">
                            <span className="relative flex h-2 w-2" aria-hidden="true">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-60 motion-reduce:hidden" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-ember" />
                            </span>
                            {data ? `Refreshed ${shortDate(data.generated_at)}` : "Free for builders"}
                        </p>
                        <h2 id="free-title" className="mt-4 text-balance font-display text-[clamp(2.2rem,4.5vw,3.5rem)] font-light leading-[1.02] tracking-[-0.04em]">
                            Build it without a bill
                        </h2>
                        <p className="mt-4 max-w-[26rem] text-[15px] leading-relaxed text-ash">Free tiers and credits for building with AI, found fresh every morning.</p>

                        {/* each list is a big counter that is also its tab */}
                        <div role="tablist" aria-label="Free for builders" className="-mx-5 mt-8 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-2 lg:overflow-visible lg:px-0">
                            {visibleTabs.map((t) => {
                                const on = active === t.id;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={on}
                                        onClick={() => pick(t.id)}
                                        className={`min-w-[8.5rem] shrink-0 cursor-pointer rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember ${
                                            on ? "border-ember bg-ember/10" : "border-fg/10 hover:border-fg/25"
                                        }`}
                                    >
                                        <span className={`block font-display text-4xl font-light leading-none tracking-[-0.03em] ${on ? "text-ember" : "text-ink"}`}>{t.count}</span>
                                        <span className="mt-2 block text-[12.5px] leading-snug text-ash">{t.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="mt-5 text-[12px] leading-relaxed text-ash/80">No affiliate links. Free plans change, so check the terms first.</p>
                    </div>

                    <div className="min-w-0" role="tabpanel">
                        {categories.length > 1 && (
                            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
                                {[{ name: ALL, count: 0 }, ...categories].map((c) => (
                                    <button
                                        key={c.name}
                                        type="button"
                                        onClick={() => (setCategory(c.name), setShown(PAGE))}
                                        aria-pressed={category === c.name}
                                        className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember ${
                                            category === c.name ? "border-ember bg-ember/10 text-ink" : "border-fg/10 text-ash hover:border-fg/25 hover:text-ink"
                                        }`}
                                    >
                                        {c.name}
                                        {c.name !== ALL && <span className="ml-1.5 font-mono text-[11px] text-ash">{c.count}</span>}
                                    </button>
                                ))}
                            </div>
                        )}

                        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {tiles.slice(0, shown).map((t, i) => (
                                <Tile key={`${active}-${category}-${t.key}`} href={t.href} name={t.name} line={t.line} tag={t.tag} foot={t.foot} index={i} still={reduce} icon={data?.icons?.[host(t.href)]} />
                            ))}
                        </ul>
                        {tiles.length > shown && (
                            <button
                                type="button"
                                onClick={() => setShown((n) => n + PAGE)}
                                className="mt-5 w-full cursor-pointer rounded-full border border-fg/15 py-3 text-sm text-ash transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:outline-ember"
                            >
                                Show {Math.min(PAGE, tiles.length - shown)} more of {tiles.length}
                            </button>
                        )}
                        {active === "new" && (
                            <p className="mt-4 text-[12px] text-ash/80">
                                New finds come from{" "}
                                <a href="https://github.com/ripienaar/free-for-dev" target="_blank" rel="noopener noreferrer" className="underline decoration-fg/25 underline-offset-4 hover:text-ember">
                                    free-for-dev
                                </a>
                                , the community list.
                            </p>
                        )}
                        {failed && <p className="mt-4 text-sm text-ash">Today&apos;s new finds didn&apos;t load. The always-free list is still here.</p>}
                    </div>
                </div>
            </div>
        </section>
    );
}
