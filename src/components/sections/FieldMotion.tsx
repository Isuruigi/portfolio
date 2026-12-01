"use client";

// The sketch that opens each field-guide chapter: a whiteboard where the idea gets drawn the way an
// engineer would explain it in a lab, marker lines that draw themselves in order, handwritten labels,
// an ember marker for the point that matters. Pure SVG and CSS. The board is a physical object, so
// it looks the same in light and dark. Lines run only while the chapter is on screen (.fg-live) and
// redraw every few seconds; visitors who ask for reduced motion see the finished board.
//   retrieval   a question is embedded, its nearest chunks circled, the answer cites them
//   agents      a planner splits the work, three workers do it, a person signs off
//   harness     the model works inside a sandbox, reaches tools, its context gets compacted
//   voice       hear, think, speak, and stop the moment the caller talks
//   serving     requests are batched onto the GPU and tokens stream out
//   quality     test cases, a score, and a regression caught before it ships
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const INK = "#262c38";
const EMBER = "#e2560b";
const BLUE = "#2b63c9";
const LOOP_MS = 11000;

// ---------------------------------------------------------------- hand-drawn primitives
// A seeded random so the server and the browser draw the same wobble
function seeded(seed: number) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s % 10000) / 10000 - 0.5;
    };
}

/** One marker stroke from a to b, slightly bowed, starting and ending a touch off the mark */
function stroke(x1: number, y1: number, x2: number, y2: number, r: () => number, wob = 2.2) {
    const mx = (x1 + x2) / 2 + r() * wob * 2;
    const my = (y1 + y2) / 2 + r() * wob * 2;
    return `M${(x1 + r() * wob).toFixed(1)} ${(y1 + r() * wob).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 + r() * wob).toFixed(1)} ${(y2 + r() * wob).toFixed(1)}`;
}

/** A box drawn as four strokes that overshoot the corners a little, the way people draw them */
function boxPath(x: number, y: number, w: number, h: number, seed: number) {
    const r = seeded(seed);
    const o = 4;
    return [stroke(x - o, y, x + w + o, y, r), stroke(x + w, y - o, x + w, y + h + o, r), stroke(x + w + o, y + h, x - o, y + h, r), stroke(x, y + h + o, x, y - o, r)].join(" ");
}

/** A loose circle that runs a little past where it started, the way a hand circles something */
function ringPath(cx: number, cy: number, rx: number, ry: number, seed: number) {
    const r = seeded(seed);
    const j = 0.05;
    const a0 = -0.7 + r() * 0.4;
    const pts = Array.from({ length: 11 }, (_, i) => {
        const a = a0 + (i / 8) * Math.PI * 2;
        const k = 1 + r() * j * 2 - (i > 8 ? 0.06 : 0);
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
    });
    // Catmull-Rom through the points, as cubic curves
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
}

/** An arrow from a to b with a little bend, and its head */
function arrowPath(x1: number, y1: number, x2: number, y2: number, seed: number, bend = 0.12) {
    const r = seeded(seed);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const cx = (x1 + x2) / 2 - dy * bend + r() * 4;
    const cy = (y1 + y2) / 2 + dx * bend + r() * 4;
    const ang = Math.atan2(y2 - cy, x2 - cx);
    const h = 11;
    const a1 = ang + Math.PI * 0.84;
    const a2 = ang - Math.PI * 0.84;
    return `M${x1} ${y1} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2} M${(x2 + Math.cos(a1) * h).toFixed(1)} ${(y2 + Math.sin(a1) * h).toFixed(1)} L${x2} ${y2} L${(x2 + Math.cos(a2) * h).toFixed(1)} ${(y2 + Math.sin(a2) * h).toFixed(1)}`;
}

/** A marker line that draws itself `at` seconds into the loop */
function Line({ d, at, color = INK, width = 2.6, dur = 0.6 }: { d: string; at: number; color?: string; width?: number; dur?: number }) {
    return (
        <path
            d={d}
            pathLength={1}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="fg-anim wb-draw"
            style={{ "--t": `${at}s`, "--dur": `${dur}s` } as CSSProperties}
        />
    );
}

/** Handwritten text that gets written in */
function Hand({ x, y, at, children, size = 24, color = INK, anchor = "middle", weight = 600 }: { x: number; y: number; at: number; children: ReactNode; size?: number; color?: string; anchor?: "start" | "middle" | "end"; weight?: number }) {
    return (
        <text
            x={x}
            y={y}
            textAnchor={anchor}
            fill={color}
            stroke={color}
            strokeWidth={0.6}
            className="fg-anim wb-write"
            style={{ fontFamily: "var(--font-hand), 'Segoe Print', cursive", fontSize: size, fontWeight: weight, "--t": `${at}s` } as CSSProperties}
        >
            {children}
        </text>
    );
}

/** A highlighter swipe behind a word */
function Highlight({ x, y, w, at }: { x: number; y: number; w: number; at: number }) {
    return <rect x={x} y={y} width={w} height={20} rx={6} fill="#ffb347" opacity={0.55} className="fg-anim wb-swipe" style={{ "--t": `${at}s`, transformOrigin: `${x}px ${y}px` } as CSSProperties} />;
}

const box = (x: number, y: number, w: number, h: number, at: number, seed: number, color = INK) => <Line d={boxPath(x, y, w, h, seed)} at={at} color={color} dur={0.8} />;
const arrow = (x1: number, y1: number, x2: number, y2: number, at: number, seed: number, color = INK, bend = 0.12) => <Line d={arrowPath(x1, y1, x2, y2, seed, bend)} at={at} color={color} dur={0.5} />;
const ring = (cx: number, cy: number, rx: number, ry: number, at: number, seed: number, color = EMBER) => <Line d={ringPath(cx, cy, rx, ry, seed)} at={at} color={color} width={3} dur={0.7} />;
const tick = (x: number, y: number, at: number, color = INK) => <Line d={`M${x - 8} ${y} L${x - 2} ${y + 7} L${x + 10} ${y - 9}`} at={at} color={color} width={3} dur={0.3} />;
const cross = (x: number, y: number, at: number) => <Line d={`M${x - 8} ${y - 8} L${x + 8} ${y + 8} M${x + 8} ${y - 8} L${x - 8} ${y + 8}`} at={at} color={EMBER} width={3} dur={0.3} />;

// ---------------------------------------------------------------- the six boards
function Retrieval() {
    // the question lands at (300,168); three chunks sit close to it, the rest further away
    const near: [number, number][] = [[278, 150], [324, 178], [292, 196]];
    const far: [number, number][] = [[240, 104], [312, 92], [372, 118], [226, 186], [380, 212], [250, 246], [330, 252], [214, 140], [392, 160]];
    const dot = (x: number, y: number) => `M${x - 1.5} ${y} a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0`;
    return (
        <>
            {box(24, 64, 176, 54, 0.1, 3)}
            <Hand x={112} y={98} at={0.5} size={19}>&quot;how do refunds work?&quot;</Hand>
            {arrow(112, 124, 196, 166, 1.0, 5)}
            <Hand x={136} y={176} at={1.2} size={19} color={BLUE}>embed</Hand>
            {[...far, ...near].map(([x, y], i) => (
                <Line key={i} d={dot(x, y)} at={1.5 + i * 0.04} width={4} dur={0.1} />
            ))}
            <Line d="M296 168 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" at={2.1} color={EMBER} width={5} dur={0.2} />
            {ring(300, 172, 50, 38, 2.4, 11)}
            <Hand x={300} y={300} at={2.8} size={20}>nearest by meaning</Hand>
            {[0, 1, 2].map((i) => (
                <g key={i}>
                    {arrow(354, 160 + i * 8, 452, 86 + i * 78, 3.2 + i * 0.25, 20 + i, INK, 0.06)}
                    {box(458, 62 + i * 78, 150, 48, 3.4 + i * 0.25, 30 + i)}
                    <Hand x={478} y={92 + i * 78} at={3.7 + i * 0.25} size={21} anchor="start" color={EMBER}>[{i + 1}]</Hand>
                    <Line d={stroke(508, 82 + i * 78, 592, 82 + i * 78, seeded(40 + i), 1)} at={3.8 + i * 0.25} width={2} color="#8a90a0" dur={0.3} />
                    <Line d={stroke(508, 96 + i * 78, 570, 96 + i * 78, seeded(50 + i), 1)} at={3.9 + i * 0.25} width={2} color="#8a90a0" dur={0.3} />
                </g>
            ))}
            <Highlight x={384} y={318} w={204} at={4.7} />
            <Hand x={486} y={334} at={4.9} size={22}>answer + cites [1][2][3]</Hand>
        </>
    );
}

function Agents() {
    const workers = [
        { x: 60, name: "search" },
        { x: 250, name: "code" },
        { x: 440, name: "write" },
    ];
    return (
        <>
            {box(240, 34, 140, 52, 0.1, 61, EMBER)}
            <Hand x={310} y={68} at={0.5} size={24} color={EMBER}>planner</Hand>
            {workers.map((w, i) => (
                <g key={w.name}>
                    {arrow(300 + (i - 1) * 30, 90, w.x + 70, 150, 1.0 + i * 0.3, 70 + i, INK, -0.08 * (i - 1))}
                    {box(w.x, 154, 140, 50, 1.3 + i * 0.3, 80 + i)}
                    <Hand x={w.x + 70} y={186} at={1.6 + i * 0.3} size={23}>{w.name}</Hand>
                    {tick(w.x + 70, 236, 2.6 + i * 0.25)}
                </g>
            ))}
            <Hand x={310} y={284} at={3.4} size={20} color="#5b6270">one job each, small tools</Hand>
            {arrow(520, 230, 560, 300, 3.9, 91, EMBER, -0.2)}
            {box(500, 300, 120, 44, 4.2, 92, EMBER)}
            <Hand x={560} y={329} at={4.5} size={21} color={EMBER}>human ok?</Hand>
            {tick(476, 322, 5.0, EMBER)}
        </>
    );
}

function Harness() {
    const tools = [
        { x: 40, y: 54, name: "files" },
        { x: 470, y: 54, name: "shell" },
        { x: 40, y: 206, name: "browser" },
        { x: 470, y: 206, name: "memory" },
    ];
    return (
        <>
            <Line d={boxPath(200, 40, 240, 220, 101)} at={0.1} color={BLUE} dur={1} width={2.4} />
            <Hand x={320} y={252} at={0.8} size={20} color={BLUE}>sandbox</Hand>
            {box(260, 110, 120, 60, 0.9, 102, EMBER)}
            <Hand x={320} y={148} at={1.3} size={26} color={EMBER}>model</Hand>
            {tools.map((t, i) => (
                <g key={t.name}>
                    {box(t.x, t.y, 130, 48, 1.7 + i * 0.3, 110 + i)}
                    <Hand x={t.x + 65} y={t.y + 32} at={2.0 + i * 0.3} size={22}>{t.name}</Hand>
                    {arrow(t.x < 300 ? 258 : 382, t.y < 150 ? 124 : 158, t.x < 300 ? 172 : 468, t.y + 24, 2.2 + i * 0.3, 120 + i)}
                </g>
            ))}
            <Hand x={40} y={300} at={3.6} size={20} anchor="start">context</Hand>
            <Line d={boxPath(122, 284, 340, 24, 130)} at={3.7} dur={0.6} />
            <Line d={`M128 296 L${128 + 300} 296`} at={4.2} color="#ffb347" width={16} dur={1.4} />
            {arrow(474, 296, 540, 296, 5.4, 131, EMBER, 0)}
            <Hand x={556} y={303} at={5.6} size={23} anchor="start" color={EMBER}>compact</Hand>
        </>
    );
}

function Voice() {
    const steps = [
        { x: 150, name: "hear", sub: "speech→text" },
        { x: 290, name: "think", sub: "the model" },
        { x: 430, name: "speak", sub: "text→speech" },
    ];
    return (
        <g transform="translate(0 -26)">
            <Line d="M30 150 q8 -26 16 0 t16 0 t16 0 t16 0" at={0.1} width={3} dur={0.6} />
            <Hand x={62} y={200} at={0.4} size={21}>caller</Hand>
            {steps.map((s, i) => (
                <g key={s.name}>
                    {arrow(i === 0 ? 100 : steps[i - 1].x + 108, 150, s.x - 6, 150, 0.7 + i * 0.6, 140 + i, INK, 0)}
                    {box(s.x, 120, 104, 60, 0.9 + i * 0.6, 150 + i, i === 1 ? EMBER : INK)}
                    <Hand x={s.x + 52} y={158} at={1.2 + i * 0.6} size={25} color={i === 1 ? EMBER : INK}>{s.name}</Hand>
                    <Hand x={s.x + 52} y={208} at={1.4 + i * 0.6} size={17} color="#5b6270">{s.sub}</Hand>
                </g>
            ))}
            {arrow(540, 150, 600, 150, 2.6, 160, INK, 0)}
            <Line d="M608 150 q6 -20 12 0 t12 0" at={2.8} color={EMBER} width={3} dur={0.4} />
            <Line d={arrowPath(600, 238, 72, 232, 172, -0.12)} at={3.4} color={INK} dur={0.9} width={2.2} />
            <Hand x={330} y={292} at={3.9} size={21}>…and back, every turn</Hand>
            {ring(316, 330, 140, 22, 4.6, 171)}
            <Hand x={316} y={337} at={4.4} size={20} color={EMBER}>barge-in: stop when they talk!</Hand>
        </g>
    );
}

function Serving() {
    return (
        <>
            <Hand x={92} y={52} at={0.1} size={21}>requests</Hand>
            {[0, 1, 2, 3, 4].map((i) => (
                <g key={i}>{box(40 + (i % 2) * 54, 72 + i * 42, 46, 30, 0.3 + i * 0.15, 200 + i)}</g>
            ))}
            <Line d="M170 70 Q 186 70 186 160 Q 186 250 170 250" at={1.2} width={3} dur={0.6} />
            <Hand x={208} y={166} at={1.5} size={21} anchor="start" color={BLUE}>batch</Hand>
            {arrow(196, 190, 268, 190, 1.8, 210, INK, 0)}
            {box(276, 70, 170, 200, 2.0, 211, EMBER)}
            <Hand x={361} y={102} at={2.4} size={26} color={EMBER}>GPU</Hand>
            {[0, 1, 2, 3].map((i) => (
                <g key={i}>
                    <Line d={boxPath(296 + i * 36, 120, 24, 130, 220 + i)} at={2.6 + i * 0.1} width={2} dur={0.4} />
                    <Line d={`M${308 + i * 36} 246 L${308 + i * 36} ${150 + i * 14}`} at={3.0 + i * 0.15} color="#ffb347" width={18} dur={0.8} />
                </g>
            ))}
            {[0, 1, 2].map((i) => (
                <g key={i}>{arrow(458, 120 + i * 50, 520 + i * 12, 120 + i * 50, 3.8 + i * 0.25, 230 + i, INK, 0)}</g>
            ))}
            <Hand x={590} y={128} at={4.6} size={22}>tokens</Hand>
            <Hand x={590} y={178} at={4.8} size={22}>stream</Hand>
            <Hand x={590} y={228} at={5.0} size={22}>out</Hand>
            <Highlight x={276} y={296} w={250} at={5.4} />
            <Hand x={400} y={312} at={5.6} size={21}>fill the GPU, keep latency low</Hand>
        </>
    );
}

function Quality() {
    const rows = ["refund policy", "angry customer", "off-topic ask", "edge case"];
    return (
        <>
            <Hand x={40} y={50} at={0.1} size={22} anchor="start">test cases</Hand>
            <Line d={stroke(40, 58, 178, 58, seeded(300), 1)} at={0.4} width={2} dur={0.3} />
            {rows.map((t, i) => (
                <g key={t}>
                    <Hand x={74} y={98 + i * 46} at={0.6 + i * 0.35} size={21} anchor="start">{t}</Hand>
                    {i === 2 ? cross(52, 92 + i * 46, 0.9 + i * 0.35) : tick(52, 92 + i * 46, 0.9 + i * 0.35)}
                </g>
            ))}
            <Line d="M262 228 A 78 78 0 0 1 418 228" at={2.3} width={3} dur={0.7} />
            <Line d="M372 168 A 78 78 0 0 1 418 228" at={2.6} color={EMBER} width={7} dur={0.5} />
            <Line d="M340 228 L 384 176" at={3.0} width={3.4} dur={0.3} />
            <Hand x={340} y={262} at={3.2} size={24}>score 0.91</Hand>
            <Line d="M460 210 L 492 188 L 520 196 L 552 150 L 576 186 L 604 138" at={3.6} color={BLUE} width={2.6} dur={0.8} />
            {ring(576, 186, 18, 18, 4.3, 310)}
            <Hand x={530} y={124} at={4.5} size={19} color={EMBER}>regression caught</Hand>
            {box(250, 292, 190, 46, 4.9, 320, EMBER)}
            <Hand x={345} y={322} at={5.2} size={24} color={EMBER}>ship it? only if ✓</Hand>
        </>
    );
}

const BOARDS: Record<string, () => ReactNode> = { retrieval: Retrieval, agents: Agents, harness: Harness, voice: Voice, serving: Serving, quality: Quality };

export default function FieldMotion({ id, className = "" }: { id: string; className?: string }) {
    const Board = BOARDS[id];
    const ref = useRef<HTMLDivElement>(null);
    const [round, setRound] = useState(0);

    // redraw the board every few seconds while it's on screen
    useEffect(() => {
        const el = ref.current;
        if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let timer: ReturnType<typeof setInterval> | undefined;
        const io = new IntersectionObserver(([e]) => {
            clearInterval(timer);
            if (e.isIntersecting) timer = setInterval(() => setRound((n) => n + 1), LOOP_MS);
        });
        io.observe(el);
        return () => {
            io.disconnect();
            clearInterval(timer);
        };
    }, []);

    if (!Board) return null;
    return (
        <div ref={ref} aria-hidden="true" className={`relative aspect-video overflow-hidden rounded-3xl border-[6px] border-[#c9ccd3] bg-[#f6f4ee] shadow-[0_20px_50px_-24px_rgba(0,0,0,0.55)] ${className}`}>
            <svg viewBox="0 0 640 360" className="block h-full w-full" preserveAspectRatio="xMidYMid meet">
                {/* ghosts of earlier sessions, half wiped off */}
                <path d="M420 40 q60 -10 120 6 M70 320 q50 8 110 -2" stroke="#d9d6cf" strokeWidth={10} strokeLinecap="round" fill="none" opacity={0.6} />
                <g key={round} className="fg-anim wb-round">
                    <Board />
                </g>
            </svg>
            {/* the marker tray along the bottom edge */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-2 w-2/5 -translate-x-1/2 rounded-t-md bg-[#c9ccd3]" />
        </div>
    );
}
