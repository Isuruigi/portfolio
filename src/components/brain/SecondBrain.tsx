"use client";

// The second brain: AI/ML engineering as a vault of linked notes, laid out like Obsidian. A file tree
// of topics on the left, the graph in the middle, the open note on the right. Search finds notes by
// meaning: the question is embedded (/api/brain/embed) and compared with every note's embedding, and
// the closest notes light up in the graph, ranked. Every note ends with a project to build.
//
// The file tree and the badges are Meta's Astryx design system, re-coloured with the site's ember
// tokens in globals.css (.brain-astryx) and scoped to this section, so nothing else on the page
// changes. The search field, view switch and phone sheet are drawn here in the same style: Astryx's
// versions pull in its motion and gesture layers, too heavy for three controls.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Hammer, Loader2, Search, Sparkles, X } from "lucide-react";
import { TreeList, type TreeListItemData } from "@astryxdesign/core/TreeList";
import { Badge } from "@astryxdesign/core/Badge";
import "@astryxdesign/core/astryx.css";
import BrainGraph, { type BrainScan } from "@/components/brain/BrainGraph";
import { BRAIN_GROUPS, NOTES_LIST, NOTE_BY_ID, groupOf, keywordNotes, nearestNotes, warmVectors, type BrainGroup, type BrainNote } from "@/lib/data/brain";
import { AGENT_API } from "@/lib/agent";
import DecodeText from "@/components/sections/DecodeText";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeMotion = (cb: () => void) => {
    const mq = matchMedia(MOTION_QUERY);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};
const WIDE_QUERY = "(min-width: 1024px)";
const subscribeWide = (cb: () => void) => {
    const mq = matchMedia(WIDE_QUERY);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};

const EXAMPLES = ["How do agents remember things?", "Make a model answer faster", "Find documents by meaning", "Detect objects in video"];
type BadgeVariant = "neutral" | "orange" | "pink" | "purple" | "green" | "warning" | "blue" | "cyan";

function NoteView({ note, onOpen, onLeave }: { note: BrainNote; onOpen: (id: string) => void; onLeave?: () => void }) {
    const g = groupOf(note.group);
    return (
        <article className="text-ink">
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant={g.badge as BadgeVariant} label={g.label} />
                <Badge variant="neutral" label={`${note.links.length} links`} />
            </div>
            <DecodeText as="h3" text={note.title} className="mt-3 font-display text-2xl font-light tracking-[-0.02em]" />
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink/90">{note.summary}</p>
            <p className="mt-3 flex gap-2 rounded-xl border border-ember/30 bg-ember-tint p-3 text-[13.5px] leading-relaxed">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-ember" aria-hidden="true" />
                <span>
                    <span className="font-medium">Now: </span>
                    {note.now}
                </span>
            </p>
            <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ash">Key ideas</p>
            <ul className="mt-2 space-y-1.5">
                {note.keyIdeas.map((k) => (
                    <li key={k} className="flex gap-2 text-[13.5px] leading-relaxed">
                        <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full" style={{ background: g.color }} aria-hidden="true" />
                        {k}
                    </li>
                ))}
            </ul>
            <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ash">Linked notes</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
                {note.links
                    .filter((l) => NOTE_BY_ID.has(l))
                    .map((l) => (
                        <button
                            key={l}
                            type="button"
                            onClick={() => onOpen(l)}
                            className="cursor-pointer rounded-md border border-fg/10 px-2 py-0.5 font-mono text-[12px] text-ink/85 transition-colors hover:border-ember/50 hover:text-ember"
                        >
                            [[{NOTE_BY_ID.get(l)!.title}]]
                        </button>
                    ))}
            </div>
            <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ash">Tools</p>
            <p className="mt-1.5 text-[13px] text-ink/85">{note.tools.join(" · ")}</p>

            {/* the project to build */}
            <div className="mt-5 rounded-2xl border border-fg/10 bg-surface p-4">
                <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ember">
                    <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                    Build it · {note.brief.level}
                </p>
                <p className="mt-2 text-[15px] font-medium">{note.brief.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink/90">{note.brief.goal}</p>
                <p className="mt-2 text-[12.5px] text-ash">
                    <span className="text-ink/80">Data:</span> {note.brief.data}
                </p>
                <ol className="mt-3 space-y-1.5">
                    {note.brief.steps.map((s, i) => (
                        <li key={s} className="flex gap-2.5 text-[13px] leading-relaxed">
                            <span className="font-mono text-[11px] text-ash">{String(i + 1).padStart(2, "0")}</span>
                            {s}
                        </li>
                    ))}
                </ol>
                <p className="mt-3 border-l-2 border-ember/60 pl-3 text-[13px] leading-relaxed">
                    <span className="font-medium">Done when: </span>
                    {note.brief.doneWhen}
                </p>
            </div>

            {g.chapter && (
                <a
                    href={`#chapter-${g.chapter}`}
                    onClick={onLeave}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-fg/10 px-3 py-1.5 text-[12.5px] text-ink/90 transition-colors hover:border-ember/50 hover:text-ember"
                >
                    See it in a real system: the {g.label.toLowerCase()} chapter
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
            )}

            {note.refs.length > 0 && (
                <>
                    <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ash">Go deeper</p>
                    <ul className="mt-1.5 space-y-1">
                        {note.refs.map((r) => (
                            <li key={r.url}>
                                <a
                                    href={r.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[13px] text-ink/85 underline decoration-fg/20 underline-offset-2 hover:text-ember"
                                >
                                    {r.title}
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </article>
    );
}

export default function SecondBrain() {
    const [selected, setSelected] = useState<string | null>(null);
    const [group, setGroup] = useState<BrainGroup | null>(null);
    const [view, setView] = useState("graph");
    const [query, setQuery] = useState("");
    // the latest search, drawn in the graph as a scan; matches are its ranked results
    const [scan, setScan] = useState<BrainScan | null>(null);
    const matches = scan?.results ?? [];
    const [searching, setSearching] = useState(false);
    const byMeaning = scan?.byMeaning ?? true;
    const [sheetOpen, setSheetOpen] = useState(false);
    const reducedMotion = useSyncExternalStore(
        subscribeMotion,
        () => matchMedia(MOTION_QUERY).matches,
        () => false,
    );
    const wide = useSyncExternalStore(
        subscribeWide,
        () => matchMedia(WIDE_QUERY).matches,
        () => true,
    );
    const askId = useRef(0);
    useEffect(warmVectors, []);

    const open = useCallback(
        (id: string) => {
            setSelected(id);
            if (!wide) setSheetOpen(true);
        },
        [wide],
    );

    const search = async (text: string) => {
        const q = text.trim();
        setQuery(text);
        if (!q) return setScan(null);
        const my = ++askId.current;
        setSearching(true);
        try {
            const r = await fetch(`${AGENT_API}/brain/embed`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: q }),
            });
            const d = r.ok ? await r.json() : null;
            if (my !== askId.current) return;
            if (d?.v) {
                // the comparison itself runs here in the browser; the scan reports how long it took
                const t0 = performance.now();
                const results = nearestNotes(d.v, 6);
                setScan({ key: my, query: q, byMeaning: true, results, ms: performance.now() - t0 });
            } else throw new Error("no vector");
        } catch {
            if (my !== askId.current) return;
            setScan({ key: my, query: q, byMeaning: false, results: keywordNotes(q, 6), ms: 0 });
        } finally {
            if (my === askId.current) setSearching(false);
        }
    };

    const note = selected ? NOTE_BY_ID.get(selected) : null;

    const tree: TreeListItemData[] = useMemo(
        () =>
            BRAIN_GROUPS.map((g) => ({
                id: `group-${g.id}`,
                label: g.label,
                startContent: <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: g.color }} aria-hidden="true" />,
                isSelected: group === g.id && !selected,
                // the active topic, and the open note's topic, are unfolded
                isExpanded: group === g.id || (selected ? NOTE_BY_ID.get(selected)?.group === g.id : false),
                onClick: () => {
                    setSelected(null);
                    setGroup(group === g.id ? null : g.id);
                },
                children: NOTES_LIST.filter((n) => n.group === g.id).map((n) => ({
                    id: n.id,
                    label: n.title,
                    isSelected: selected === n.id,
                    onClick: () => open(n.id),
                })),
            })),
        [group, selected, open],
    );

    // Escape closes the phone sheet first, then clears the search
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            if (sheetOpen) return setSheetOpen(false);
            askId.current++;
            setSearching(false);
            setScan(null);
            setQuery("");
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [sheetOpen]);

    // the phone sheet takes focus when it opens and gives it back when it closes
    const sheetRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!sheetOpen) return;
        const back = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        sheetRef.current?.focus();
        return () => {
            document.body.style.overflow = overflow;
            back?.focus?.({ preventScroll: true });
        };
    }, [sheetOpen]);

    const clear = () => {
        askId.current++;
        setSearching(false);
        setQuery("");
        setScan(null);
    };

    return (
        <div className="brain-astryx text-ink">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <form
                    role="search"
                    className="w-full max-w-[560px]"
                    onSubmit={(e) => {
                        e.preventDefault();
                        search(query);
                    }}
                >
                    <label htmlFor="brain-search" className="mb-1.5 block text-[13px] font-medium text-ink">
                        Search the brain by meaning
                    </label>
                    <div className="flex h-11 items-center gap-2 rounded-xl border border-fg/15 bg-surface px-3 transition-colors focus-within:border-ember/70 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ember)_18%,transparent)]">
                        <Search className="h-4 w-4 shrink-0 text-ash" aria-hidden="true" />
                        <input
                            id="brain-search"
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="How do agents remember things?"
                            autoComplete="off"
                            enterKeyHint="search"
                            className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ash/70 [&::-webkit-search-cancel-button]:hidden"
                        />
                        {searching && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-ember" aria-label="Searching" />}
                        {query && !searching && (
                            <button
                                type="button"
                                onClick={clear}
                                aria-label="Clear search"
                                className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-md text-ash hover:bg-fg/10 hover:text-ink"
                            >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                        )}
                        <button
                            type="submit"
                            className="shrink-0 cursor-pointer rounded-lg bg-ember px-3 py-1 text-[13px] font-medium text-on-ember transition-opacity hover:opacity-90"
                        >
                            Search
                        </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {EXAMPLES.map((e) => (
                            <button
                                key={e}
                                type="button"
                                onClick={() => search(e)}
                                className="cursor-pointer rounded-full border border-fg/10 px-2.5 py-1 text-[12px] text-ash transition-colors hover:border-ember/50 hover:text-ink"
                            >
                                {e}
                            </button>
                        ))}
                    </div>
                </form>
                <div role="group" aria-label="Brain view" className="flex shrink-0 self-start rounded-xl border border-fg/10 bg-surface p-1 lg:self-end">
                    {[
                        ["graph", "Graph"],
                        ["notes", "Notes"],
                    ].map(([v, l]) => (
                        <button
                            key={v}
                            type="button"
                            aria-pressed={view === v}
                            onClick={() => setView(v)}
                            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] transition-colors ${view === v ? "bg-surface-2 font-medium text-ink shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--fg)_14%,transparent)]" : "text-ash hover:text-ink"}`}
                        >
                            {l}
                        </button>
                    ))}
                </div>
            </div>

            {matches.length > 0 && (
                <div className="mt-3 rounded-xl border border-fg/10 bg-surface p-3" aria-live="polite">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ash">
                        {byMeaning
                            ? `Scan · closest by meaning · ${NOTES_LIST.length} notes compared in ${(scan?.ms ?? 0) < 0.1 ? "<0.1" : (scan?.ms ?? 0).toFixed(1)} ms`
                            : "Matching words (meaning search is offline)"}{" "}
                        · Esc to clear
                    </p>
                    <ol className="mt-2 flex flex-wrap gap-1.5">
                        {matches.map((m, i) => {
                            const n = NOTE_BY_ID.get(m.id)!;
                            return (
                                <li key={m.id}>
                                    <button
                                        type="button"
                                        onClick={() => open(m.id)}
                                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-fg/10 px-2.5 py-1.5 text-left text-[13px] transition-colors hover:border-ember/50"
                                    >
                                        <span className="font-mono text-[11px] text-ember">{i + 1}</span>
                                        <span className="h-2 w-2 rounded-full" style={{ background: groupOf(n.group).color }} aria-hidden="true" />
                                        {n.title}
                                        {byMeaning && <span className="font-mono text-[10.5px] text-ash">{Math.round(m.score * 100)}%</span>}
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)_340px]">
                {/* the vault, like Obsidian's file explorer */}
                <div className="hidden max-h-[640px] overflow-y-auto rounded-2xl border border-fg/10 p-2 lg:block">
                    <TreeList
                        items={tree}
                        density="compact"
                        aria-label="Notes by topic"
                        header={<p className="px-2 pb-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ash">Vault · {NOTES_LIST.length} notes</p>}
                    />
                </div>

                {view === "graph" ? (
                    <div className="h-[460px] lg:h-[640px]">
                        <BrainGraph selected={selected} onSelect={open} scan={scan} group={group} reducedMotion={reducedMotion} />
                    </div>
                ) : (
                    <ul className="grid max-h-[640px] grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                        {NOTES_LIST.filter((n) => !group || n.group === group).map((n) => (
                            <li key={n.id}>
                                <button
                                    type="button"
                                    onClick={() => open(n.id)}
                                    className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${selected === n.id ? "border-ember/60 bg-ember-tint" : "border-fg/10 bg-surface hover:border-fg/25"}`}
                                >
                                    <span className="flex items-center gap-2 text-[14px] font-medium">
                                        <span className="h-2 w-2 rounded-full" style={{ background: groupOf(n.group).color }} aria-hidden="true" />
                                        {n.title}
                                    </span>
                                    <span className="mt-1 line-clamp-2 block text-[12.5px] leading-relaxed text-ash">{n.summary}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                {/* the open note */}
                <div className="hidden max-h-[640px] overflow-y-auto rounded-2xl border border-fg/10 p-4 lg:block">
                    {note ? (
                        <NoteView note={note} onOpen={open} />
                    ) : (
                        <div className="text-[14px] leading-relaxed text-ash">
                            <p className="font-display text-xl font-light text-ink">Pick a note</p>
                            <p className="mt-2">
                                Each dot is a concept an AI engineer works with today, from context engineering to segmentation. Lines are links between notes.
                                Open one to read it, follow its links, and get a project to build it yourself.
                            </p>
                            <p className="mt-3">Or search by meaning above: it compares your question with every note, not just the words.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* phones: the note opens in a sheet */}
            {!wide && note && sheetOpen && (
                <div className="fixed inset-0 z-[70] flex flex-col justify-end">
                    <button
                        type="button"
                        aria-label="Close note"
                        onClick={() => setSheetOpen(false)}
                        className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[2px]"
                    />
                    <div
                        ref={sheetRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label={note.title}
                        tabIndex={-1}
                        className="relative max-h-[86vh] overflow-y-auto overscroll-contain rounded-t-3xl border-t border-fg/15 bg-void px-5 pb-8 pt-3 outline-none shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.6)]"
                    >
                        <div className="sticky top-0 z-10 -mx-5 mb-2 flex items-center justify-between bg-void px-5 pb-2 pt-1">
                            <span className="mx-auto h-1 w-10 rounded-full bg-fg/20" aria-hidden="true" />
                            <button
                                type="button"
                                onClick={() => setSheetOpen(false)}
                                aria-label="Close"
                                className="absolute right-4 top-0 grid h-8 w-8 cursor-pointer place-items-center rounded-full text-ash hover:bg-fg/10 hover:text-ink"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                        <NoteView note={note} onOpen={open} onLeave={() => setSheetOpen(false)} />
                    </div>
                </div>
            )}
        </div>
    );
}
