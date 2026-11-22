"use client";

// The second brain's graph view, in the spirit of Obsidian's: every note is a dot sized by how many
// links it has, pulled toward its topic's cluster, linked to related notes. Hover a dot to light up its
// neighbours, click to open the note, scroll to zoom, drag the canvas to pan, drag a dot to move it.
// The layout is a d3-force simulation; positions are written straight to the SVG each tick, so React
// only re-renders when the focus or the search results change.
import { useEffect, useMemo, useRef, useState } from "react";
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type Simulation, type SimulationNodeDatum } from "d3-force";
import { BRAIN_GROUPS, BRAIN_LINKS, NOTES_LIST, groupOf, type BrainGroup } from "@/lib/data/brain";

interface Node extends SimulationNodeDatum {
    id: string;
    title: string;
    group: BrainGroup;
    deg: number;
}
interface Link {
    source: Node | string;
    target: Node | string;
}

/** A search, drawn as a scan: the question's dot, the wave, and lines to the closest notes */
export interface BrainScan {
    /** Changes with every search, so the scan replays */
    key: number;
    query: string;
    /** false when meaning search was offline and words were matched instead */
    byMeaning: boolean;
    /** Ranked results, best first; score is cosine similarity for a meaning search */
    results: { id: string; score: number }[];
    /** How long the in-browser comparison took */
    ms: number;
}

interface Props {
    selected: string | null;
    onSelect: (id: string) => void;
    scan: BrainScan | null;
    /** Only show this topic's notes in full colour */
    group: BrainGroup | null;
    reducedMotion: boolean;
}

const radius = (deg: number) => 3.5 + Math.sqrt(deg) * 2.2;

export default function BrainGraph({ selected, onSelect, scan, group, reducedMotion }: Props) {
    const boxRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const viewRef = useRef<SVGGElement>(null);
    const nodeEls = useRef(new Map<string, SVGGElement>());
    const linkEls = useRef<(SVGLineElement | null)[]>([]);
    const simRef = useRef<Simulation<Node, Link> | null>(null);
    const zoom = useRef({ k: 1, x: 0, y: 0 });
    const [hover, setHover] = useState<string | null>(null);
    const [k, setK] = useState(1);
    const [size, setSize] = useState({ w: 800, h: 560 });
    // phones get a lighter scan: a shorter wave and a single ping
    const [lite] = useState(() => matchMedia("(max-width: 640px)").matches);
    const scanLineEls = useRef(new Map<string, SVGLineElement>());

    const { nodes, links } = useMemo(() => {
        const deg = new Map<string, number>();
        for (const l of BRAIN_LINKS) {
            deg.set(l.source, (deg.get(l.source) || 0) + 1);
            deg.set(l.target, (deg.get(l.target) || 0) + 1);
        }
        const nodes: Node[] = NOTES_LIST.map((n) => ({ id: n.id, title: n.title, group: n.group, deg: deg.get(n.id) || 0 }));
        const links: Link[] = BRAIN_LINKS.map((l) => ({ ...l }));
        return { nodes, links };
    }, []);

    const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

    // At rest only the biggest hubs are named, so the graph reads as clusters rather than a word cloud
    const hubCut = useMemo(() => [...nodes].sort((a, b) => b.deg - a.deg)[6]?.deg ?? 99, [nodes]);

    const neighbours = useMemo(() => {
        const m = new Map<string, Set<string>>();
        for (const l of BRAIN_LINKS) {
            if (!m.has(l.source)) m.set(l.source, new Set());
            if (!m.has(l.target)) m.set(l.target, new Set());
            m.get(l.source)!.add(l.target);
            m.get(l.target)!.add(l.source);
        }
        return m;
    }, []);

    // Size follows the container
    useEffect(() => {
        const el = boxRef.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(320, e.contentRect.width), h: Math.max(360, e.contentRect.height) }));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const applyZoom = () => {
        const z = zoom.current;
        viewRef.current?.setAttribute("transform", `translate(${z.x},${z.y}) scale(${z.k})`);
    };

    /** The reader has zoomed, panned or opened a note: stop re-framing the view for them */
    const touched = useRef(false);
    const sizeRef = useRef(size);
    sizeRef.current = size;

    /** Frame every note in the view (or just the given points), with room for labels */
    const fit = (animate: boolean, pts?: { x: number; y: number }[], pad = 48, maxK = 1.6) => {
        const xs = pts ? pts.map((p) => p.x) : nodes.map((n) => n.x ?? 0);
        const ys = pts ? pts.map((p) => p.y) : nodes.map((n) => n.y ?? 0);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const { w, h } = sizeRef.current;
        const tk = Math.min(maxK, Math.max(0.5, Math.min((w - pad * 2) / Math.max(1, x1 - x0), (h - pad * 2) / Math.max(1, y1 - y0))));
        const target = { k: tk, x: w / 2 - ((x0 + x1) / 2) * tk, y: h / 2 - ((y0 + y1) / 2) * tk };
        glide(target, animate ? 500 : 0);
    };

    const glideRaf = useRef(0);
    const glideEnd = useRef<ReturnType<typeof setTimeout>>(undefined);
    const glide = (target: { k: number; x: number; y: number }, ms: number) => {
        cancelAnimationFrame(glideRaf.current);
        clearTimeout(glideEnd.current);
        const z = zoom.current;
        const land = () => {
            cancelAnimationFrame(glideRaf.current);
            Object.assign(z, target);
            applyZoom();
            setK(z.k);
        };
        if (ms <= 0) return land();
        // browsers pause animation frames in background tabs; the view still lands where it should
        glideEnd.current = setTimeout(land, ms + 120);
        const from = { ...z };
        const t0 = performance.now();
        const step = (now: number) => {
            const p = Math.min(1, Math.max(0, (now - t0) / ms));
            const e = 1 - Math.pow(1 - p, 3);
            z.k = from.k + (target.k - from.k) * e;
            z.x = from.x + (target.x - from.x) * e;
            z.y = from.y + (target.y - from.y) * e;
            applyZoom();
            if (p < 1) glideRaf.current = requestAnimationFrame(step);
            else setK(z.k);
        };
        glideRaf.current = requestAnimationFrame(step);
    };

    // The simulation: topics sit around a ring, related notes pull together, everything repels a little
    useEffect(() => {
        const { w, h } = size;
        const anchor = new Map(
            BRAIN_GROUPS.map((g, i) => {
                const a = (i / BRAIN_GROUPS.length) * Math.PI * 2 - Math.PI / 2;
                return [g.id, { x: w / 2 + Math.cos(a) * w * 0.34, y: h / 2 + Math.sin(a) * h * 0.36 }];
            }),
        );
        nodes.forEach((n) => {
            if (n.x === undefined) {
                const a = anchor.get(n.group)!;
                n.x = a.x + (Math.random() - 0.5) * 60;
                n.y = a.y + (Math.random() - 0.5) * 60;
            }
        });
        // most links cross topics, so they pull gently; links inside a topic hold its cluster together
        const sameTopic = (l: Link) => (l.source as Node).group === (l.target as Node).group;
        const sim = forceSimulation<Node, Link>(nodes)
            .force(
                "link",
                forceLink<Node, Link>(links)
                    .id((d) => d.id)
                    .distance((l) => (sameTopic(l) ? 50 : 120))
                    .strength((l) => (sameTopic(l) ? 0.35 : 0.025)),
            )
            .force("charge", forceManyBody().strength(-70).distanceMax(260))
            .force(
                "collide",
                forceCollide<Node>((d) => radius(d.deg) + 8),
            )
            .force("x", forceX<Node>((d) => anchor.get(d.group)!.x).strength(0.16))
            .force("y", forceY<Node>((d) => anchor.get(d.group)!.y).strength(0.16));
        const draw = () => {
            for (const n of nodes) nodeEls.current.get(n.id)?.setAttribute("transform", `translate(${n.x!.toFixed(1)},${n.y!.toFixed(1)})`);
            links.forEach((l, i) => {
                const el = linkEls.current[i];
                const s = l.source as Node;
                const t = l.target as Node;
                if (!el || s.x === undefined || t.x === undefined) return;
                el.setAttribute("x1", s.x.toFixed(1));
                el.setAttribute("y1", s.y!.toFixed(1));
                el.setAttribute("x2", t.x.toFixed(1));
                el.setAttribute("y2", t.y!.toFixed(1));
            });
            for (const [id, el] of scanLineEls.current) {
                const n = byId.get(id);
                if (!n || n.x === undefined) continue;
                el.setAttribute("x2", n.x.toFixed(1));
                el.setAttribute("y2", n.y!.toFixed(1));
            }
        };
        // Lay it out up front (a few milliseconds for 52 notes) so it appears settled and framed, not
        // as an exploding hairball; the simulation stays live for dragging dots
        sim.stop();
        sim.tick(300);
        draw();
        if (!touched.current) fit(false);
        sim.on("tick", draw);
        simRef.current = sim;
        return () => {
            sim.stop();
        };
        // fit reads the latest size through a ref
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nodes, links, size]);

    // A selected note glides to the centre of the view
    useEffect(() => {
        if (!selected) return;
        const n = nodes.find((x) => x.id === selected);
        if (!n || n.x === undefined) return;
        touched.current = true;
        const tk = Math.max(zoom.current.k, 1.25);
        glide({ k: tk, x: size.w / 2 - n.x * tk, y: size.h / 2 - n.y! * tk }, reducedMotion ? 0 : 550);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected, nodes, size, reducedMotion]);

    // The scan: the question lands where its closest notes pull it (their positions weighted by how
    // close each one is), a wave sweeps out from there, and each note locks on as the wave reaches it
    const matches = useMemo(() => new Map((scan?.results ?? []).map((m, i) => [m.id, i + 1])), [scan]);
    const wave = lite ? 520 : 820;
    const scanGeom = useMemo(() => {
        if (!scan?.results.length) return null;
        const pts = scan.results.map((m) => ({ ...m, n: byId.get(m.id) })).filter((p) => p.n?.x !== undefined);
        if (!pts.length) return null;
        const top = pts[0].score;
        let sx = 0;
        let sy = 0;
        let sw = 0;
        for (const p of pts) {
            const w = scan.byMeaning ? Math.exp((p.score - top) * 25) : 1;
            sx += p.n!.x! * w;
            sy += p.n!.y! * w;
            sw += w;
        }
        let qx = sx / sw;
        let qy = sy / sw;
        // step the question's dot out from the graph's middle until it sits in clear space, so its
        // label and the lock-ons never pile up on one another
        const cx = nodes.reduce((acc, n) => acc + (n.x ?? 0), 0) / nodes.length;
        const cy = nodes.reduce((acc, n) => acc + (n.y ?? 0), 0) / nodes.length;
        const d0 = Math.hypot(qx - cx, qy - cy);
        const [ux, uy] = d0 > 1 ? [(qx - cx) / d0, (qy - cy) / d0] : [0, -1];
        const clear = (x: number, y: number) => nodes.every((n) => Math.hypot((n.x ?? 0) - x, (n.y ?? 0) - y) >= radius(n.deg) + 44);
        for (let i = 0; i < 40 && !clear(qx, qy); i++) {
            qx += ux * 8;
            qy += uy * 8;
        }
        const dists = pts.map((p) => Math.hypot(p.n!.x! - qx, p.n!.y! - qy));
        const maxD = Math.max(...dists, 1);
        return {
            qx,
            qy,
            maxD,
            // the label grows away from the nearer edge of the graph
            anchor: (qx > cx ? "end" : "start") as "end" | "start",
            hits: pts.map((p, i) => ({
                id: p.id,
                score: p.score,
                rank: i + 1,
                x: p.n!.x!,
                y: p.n!.y!,
                delay: Math.round((dists[i] / maxD) * wave),
                // a hit with another hit close by shows only its rank, so the labels stay readable
                crowded: pts.some((o, j) => j !== i && Math.hypot(o.n!.x! - p.n!.x!, o.n!.y! - p.n!.y!) < 46),
            })),
        };
        // positions are re-read when the layout changes size
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scan, byId, size, wave]);

    // Each new scan frames the question and what it found
    useEffect(() => {
        if (!scanGeom) return;
        fit(!reducedMotion, [{ x: scanGeom.qx, y: scanGeom.qy }, ...scanGeom.hits], 72, 2.2);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scanGeom]);

    // Zoom with the wheel (around the pointer), pan by dragging the canvas, drag a dot to move it
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const onWheel = (e: WheelEvent) => {
            // plain scrolling keeps scrolling the page; ctrl/cmd + scroll (and trackpad pinch) zooms
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            touched.current = true;
            const r = svg.getBoundingClientRect();
            const px = e.clientX - r.left;
            const py = e.clientY - r.top;
            const z = zoom.current;
            const nk = Math.min(3, Math.max(0.5, z.k * Math.exp(-e.deltaY * 0.0015)));
            z.x = px - ((px - z.x) / z.k) * nk;
            z.y = py - ((py - z.y) / z.k) * nk;
            z.k = nk;
            applyZoom();
            setK(nk);
        };
        let drag: { kind: "pan" | "node"; id?: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null = null;
        const onDown = (e: PointerEvent) => {
            const target = (e.target as Element).closest<SVGGElement>("[data-node]");
            const z = zoom.current;
            drag = target
                ? { kind: "node", id: target.dataset.node!, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, moved: false }
                : { kind: "pan", sx: e.clientX, sy: e.clientY, ox: z.x, oy: z.y, moved: false };
            svg.setPointerCapture(e.pointerId);
        };
        const onMove = (e: PointerEvent) => {
            if (!drag) return;
            const dx = e.clientX - drag.sx;
            const dy = e.clientY - drag.sy;
            if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
            if (!drag.moved) return;
            const z = zoom.current;
            touched.current = true;
            if (drag.kind === "pan") {
                z.x = drag.ox + dx;
                z.y = drag.oy + dy;
                applyZoom();
            } else {
                const n = nodes.find((x) => x.id === drag!.id);
                const r = svg.getBoundingClientRect();
                if (!n) return;
                n.fx = (e.clientX - r.left - z.x) / z.k;
                n.fy = (e.clientY - r.top - z.y) / z.k;
                simRef.current?.alphaTarget(0.25).restart();
            }
        };
        const onUp = (e: PointerEvent) => {
            if (drag?.kind === "node") {
                const n = nodes.find((x) => x.id === drag!.id);
                if (n) {
                    n.fx = null;
                    n.fy = null;
                }
                simRef.current?.alphaTarget(0);
                // a cancelled touch means the page took over to scroll: that is not a tap
                if (!drag.moved && drag.id && e.type === "pointerup") onSelect(drag.id);
            }
            drag = null;
            if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId);
        };
        svg.addEventListener("wheel", onWheel, { passive: false });
        svg.addEventListener("pointerdown", onDown);
        svg.addEventListener("pointermove", onMove);
        svg.addEventListener("pointerup", onUp);
        svg.addEventListener("pointercancel", onUp);
        return () => {
            svg.removeEventListener("wheel", onWheel);
            svg.removeEventListener("pointerdown", onDown);
            svg.removeEventListener("pointermove", onMove);
            svg.removeEventListener("pointerup", onUp);
            svg.removeEventListener("pointercancel", onUp);
        };
    }, [nodes, onSelect]);

    const zoomBy = (f: number) => {
        touched.current = true;
        const z = zoom.current;
        const nk = Math.min(3, Math.max(0.5, z.k * f));
        z.x = size.w / 2 - ((size.w / 2 - z.x) / z.k) * nk;
        z.y = size.h / 2 - ((size.h / 2 - z.y) / z.k) * nk;
        z.k = nk;
        applyZoom();
        setK(nk);
    };

    // What's in focus: the hovered note, else the selected one, and its neighbours
    const focus = hover || selected;
    const near = focus ? neighbours.get(focus) : null;
    const searching = matches.size > 0;
    const hitOf = new Map(scanGeom?.hits.map((h) => [h.id, h]) ?? []);
    const kf = Math.max(0.8, k * 0.85);
    const halo = { paintOrder: "stroke" as const, stroke: "var(--void)", strokeWidth: 3.5 / Math.max(0.8, k), strokeLinejoin: "round" as const };
    const lit = (id: string, g: BrainGroup) =>
        searching ? matches.has(id) || id === focus : focus ? id === focus || !!near?.has(id) : group ? g === group : true;

    return (
        <div
            ref={boxRef}
            className="relative h-full w-full overflow-hidden rounded-2xl border border-fg/10 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.025)_1px,transparent_1px)] [background-size:22px_22px]"
        >
            <svg
                ref={svgRef}
                width={size.w}
                height={size.h}
                className="block cursor-grab touch-pan-y select-none active:cursor-grabbing"
                role="img"
                aria-label="Graph of AI and ML engineering notes. Use the list to open a note."
            >
                <g ref={viewRef}>
                    <g>
                        {links.map((l, i) => {
                            const s = typeof l.source === "string" ? l.source : l.source.id;
                            const t = typeof l.target === "string" ? l.target : l.target.id;
                            const on = focus && (s === focus || t === focus);
                            const g = NOTES_LIST.find((n) => n.id === (s === focus ? s : t))?.group;
                            return (
                                <line
                                    key={`${s}-${t}`}
                                    ref={(el) => {
                                        linkEls.current[i] = el;
                                    }}
                                    stroke={on && g ? groupOf(g).color : "currentColor"}
                                    strokeOpacity={on ? 0.9 : focus || searching ? 0.05 : 0.14}
                                    strokeWidth={on ? 1.4 : 0.8}
                                    className="text-ink transition-[stroke-opacity] duration-200"
                                />
                            );
                        })}
                    </g>
                    {/* scan lines: drawn from the question to each note as the wave reaches it */}
                    {scanGeom && scan && (
                        <g key={`lines-${scan.key}`} className="pointer-events-none">
                            {scanGeom.hits.map((h) => (
                                <line
                                    key={h.id}
                                    ref={(el) => {
                                        if (el) scanLineEls.current.set(h.id, el);
                                        else scanLineEls.current.delete(h.id);
                                    }}
                                    x1={scanGeom.qx}
                                    y1={scanGeom.qy}
                                    x2={h.x}
                                    y2={h.y}
                                    pathLength={1}
                                    stroke="var(--ember)"
                                    strokeWidth={(h.rank === 1 ? 1.8 : 1.2) / Math.max(0.6, k)}
                                    strokeOpacity={h.rank === 1 ? 0.95 : 0.6}
                                    className="scan-line"
                                    style={{ animationDelay: `${Math.round(h.delay * 0.5)}ms` }}
                                />
                            ))}
                        </g>
                    )}
                    {nodes.map((n) => {
                        const on = lit(n.id, n.group);
                        const rank = matches.get(n.id);
                        const hit = hitOf.get(n.id);
                        const showLabel = focus || searching ? n.id === focus || !!near?.has(n.id) || rank !== undefined : n.deg >= hubCut || k >= 1.7;
                        const r = radius(n.deg);
                        return (
                            <g
                                key={n.id}
                                data-node={n.id}
                                ref={(el) => {
                                    if (el) nodeEls.current.set(n.id, el);
                                    else nodeEls.current.delete(n.id);
                                }}
                                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(n.id)}
                                onPointerLeave={() => setHover(null)}
                                className="cursor-pointer"
                                style={{ opacity: on ? 1 : 0.18, transition: "opacity 200ms" }}
                            >
                                {n.id === selected && !hit && (
                                    <circle r={r + 6} fill="none" stroke={groupOf(n.group).color} strokeWidth={1.5} strokeOpacity={0.8} />
                                )}
                                <circle r={r} fill={groupOf(n.group).color} />
                                {/* lock-on: scan-frame corners snap onto the note when the wave reaches it */}
                                {hit && scan && (
                                    <g key={`lock-${scan.key}`} className="pointer-events-none">
                                        <path
                                            d={corners(r + 7)}
                                            fill="none"
                                            stroke="var(--ember)"
                                            strokeWidth={1.6 / Math.max(0.6, k)}
                                            strokeLinecap="round"
                                            className="scan-lock"
                                            style={{ animationDelay: `${hit.delay}ms` }}
                                        />
                                        <text
                                            x={r + 10}
                                            y={-r - 9}
                                            fontSize={10 / kf}
                                            className="scan-fade fill-ember font-mono"
                                            style={{ ...halo, animationDelay: `${hit.delay + 140}ms` }}
                                        >
                                            {hit.rank}
                                            {scan.byMeaning && !hit.crowded ? ` · ${Math.round(hit.score * 100)}%` : ""}
                                        </text>
                                    </g>
                                )}
                                {showLabel && (
                                    <text
                                        y={r + 12 / Math.max(0.8, k * 0.85)}
                                        textAnchor="middle"
                                        fontSize={11 / Math.max(0.8, k * 0.85)}
                                        className="pointer-events-none fill-ink"
                                        style={halo}
                                    >
                                        {n.title}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                    {/* the question itself: a bright dot with a crosshair, a ping, and the wave it sends out */}
                    {scanGeom && scan && (
                        <g key={`q-${scan.key}`} transform={`translate(${scanGeom.qx.toFixed(1)},${scanGeom.qy.toFixed(1)})`} className="pointer-events-none">
                            <circle
                                r={scanGeom.maxD + 12}
                                fill="var(--ember)"
                                fillOpacity={0.05}
                                stroke="var(--ember)"
                                strokeWidth={1.2 / Math.max(0.6, k)}
                                className="scan-wave"
                                style={{ animationDuration: `${wave}ms` }}
                            />
                            <circle
                                r={8}
                                fill="none"
                                stroke="var(--ember)"
                                strokeWidth={1.2 / Math.max(0.6, k)}
                                className="scan-ping"
                                style={{ animationIterationCount: lite ? 1 : 3 }}
                            />
                            <path
                                d="M-16 0H-10M10 0H16M0 -16V-10M0 10V16"
                                stroke="var(--ember)"
                                strokeWidth={1.4 / Math.max(0.6, k)}
                                strokeLinecap="round"
                            />
                            <circle r={9} fill="none" stroke="var(--ember)" strokeOpacity={0.45} strokeWidth={1 / Math.max(0.6, k)} />
                            <circle r={4.5} fill="var(--ember)" />
                            <text x={scanGeom.anchor === "end" ? 10 : -10} y={-20} textAnchor={scanGeom.anchor} fontSize={10.5 / kf} className="fill-ember font-mono" style={halo}>
                                “{scan.query.length > 34 ? `${scan.query.slice(0, 33)}…` : scan.query}”
                            </text>
                        </g>
                    )}
                </g>
            </svg>
            <div className="absolute bottom-3 right-3 flex overflow-hidden rounded-full border border-fg/15 bg-surface/90 backdrop-blur">
                <button type="button" onClick={() => zoomBy(1.25)} aria-label="Zoom in" className="h-8 w-8 cursor-pointer text-ink hover:text-ember">
                    +
                </button>
                <button
                    type="button"
                    onClick={() => zoomBy(0.8)}
                    aria-label="Zoom out"
                    className="h-8 w-8 cursor-pointer border-l border-fg/15 text-ink hover:text-ember"
                >
                    −
                </button>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-3 right-24 font-mono text-[10.5px] leading-snug text-ash">
                <span className="hidden sm:inline">Drag to pan · ctrl + scroll to zoom · click a note</span>
                <span className="sm:hidden">Tap a dot to open it · swipe sideways to pan</span>
            </p>
        </div>
    );
}

/** Four scan-frame corners around a dot, s from its centre */
function corners(s: number) {
    const c = s * 0.55;
    return `M${-s} ${-s + c}V${-s}H${-s + c}M${s - c} ${-s}H${s}V${-s + c}M${s} ${s - c}V${s}H${s - c}M${-s + c} ${s}H${-s}V${s - c}`;
}
