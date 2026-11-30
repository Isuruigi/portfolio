// The motion graphic that opens each field-guide chapter: one looping scene that shows the chapter's
// idea in motion. Pure SVG and CSS (no video, a few kilobytes for all six), drawn in the site's own
// colours so it follows the light and dark themes. Like the emblems, the motion runs only while the
// chapter is on screen (the parent adds .fg-live) and stops for visitors who ask for reduced motion.
//   retrieval   a question lands among stored chunks, the nearest three light up and are cited
//   agents      a planner hands work to three workers, results come back, a person signs off
//   harness     the model works inside a sandbox, reaching out to tools while its context is compacted
//   voice       the caller speaks, the line hears, thinks and speaks back, turn by turn
//   serving     requests queue, are batched onto the GPUs, and tokens stream out
//   quality     test cases pass or fail, the score settles, and a regression is caught before shipping
import type { CSSProperties, ReactNode } from "react";

const EMBER = "var(--ember)";
const INK = "var(--ink)";
const ASH = "var(--ash)";
const BAD = "var(--inferno-3)";

const label: CSSProperties = { fontFamily: "var(--font-martian-mono), ui-monospace, monospace", fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase" };

function Label({ x, y, children, anchor = "middle", color = ASH }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; color?: string }) {
    return (
        <text x={x} y={y} textAnchor={anchor} fill={color} style={label}>
            {children}
        </text>
    );
}

/** A rounded box with a label, the building block of most scenes */
function Box({ x, y, w, h, text, accent = false, pulse = false }: { x: number; y: number; w: number; h: number; text: string; accent?: boolean; pulse?: boolean }) {
    return (
        <g className={pulse ? "fg-anim fg-pulse" : undefined} style={pulse ? { transformOrigin: `${x + w / 2}px ${y + h / 2}px` } : undefined}>
            <rect x={x} y={y} width={w} height={h} rx={10} fill={accent ? EMBER : "var(--surface-2)"} fillOpacity={accent ? 0.16 : 1} stroke={accent ? EMBER : INK} strokeOpacity={accent ? 0.9 : 0.22} />
            <Label x={x + w / 2} y={y + h / 2 + 3.5} color={accent ? EMBER : INK}>
                {text}
            </Label>
        </g>
    );
}

/** A dot that runs along a path, fading in and out at the ends */
function Runner({ d, dur = 2.4, delay = 0, r = 3.5, color = EMBER, back = false }: { d: string; dur?: number; delay?: number; r?: number; color?: string; back?: boolean }) {
    return (
        <circle
            r={r}
            fill={color}
            className={`fg-anim ${back ? "fg-travel" : "mg-move"}`}
            style={{ offsetPath: `path('${d}')`, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
        />
    );
}

const wire = { fill: "none", stroke: INK, strokeOpacity: 0.2 } as const;

/** Deterministic scatter for the vector space, so the server and the browser draw the same dots */
function scatter(n: number, cx: number, cy: number, rx: number, ry: number) {
    const out: [number, number][] = [];
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) % 10000) / 10000;
    while (out.length < n) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd());
        out.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]);
    }
    return out;
}

function Retrieval() {
    const q = { x: 318, y: 168 };
    const near: [number, number][] = [
        [352, 138],
        [356, 196],
        [290, 204],
    ];
    const cards = [62, 138, 214];
    const dots = scatter(34, 318, 168, 104, 92).filter(([x, y]) => Math.hypot(x - q.x, y - q.y) > 26 && near.every(([nx, ny]) => Math.hypot(x - nx, y - ny) > 14));
    return (
        <>
            {/* the question, embedded */}
            <rect x={34} y={150} width={118} height={36} rx={18} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.25} />
            <Label x={93} y={171.5} color={INK}>
                question
            </Label>
            <path d="M152 168 H214" {...wire} strokeDasharray="3 5" className="fg-anim fg-dash" />
            <Label x={183} y={158}>
                embed
            </Label>
            <Runner d={`M152 168 L${q.x} ${q.y}`} dur={3} />

            {/* the vector space: every stored chunk is a dot */}
            <ellipse cx={318} cy={168} rx={116} ry={104} fill="none" stroke={INK} strokeOpacity={0.14} strokeDasharray="2 6" />
            {dots.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={2.6} fill={INK} fillOpacity={0.3} />
            ))}
            <circle cx={q.x} cy={q.y} r={64} fill={EMBER} fillOpacity={0.06} stroke={EMBER} className="fg-anim mg-ring" style={{ transformOrigin: `${q.x}px ${q.y}px` }} />
            {near.map(([x, y], i) => (
                <g key={i}>
                    <path d={`M${q.x} ${q.y} L${x} ${y}`} pathLength={1} fill="none" stroke={EMBER} strokeWidth={1.6} className="fg-anim mg-draw" style={{ animationDelay: `${0.5 + i * 0.25}s` }} />
                    <circle cx={x} cy={y} r={5} fill={EMBER} className="fg-anim mg-show" style={{ animationDelay: `${0.5 + i * 0.25}s` }} />
                </g>
            ))}
            <circle cx={q.x} cy={q.y} r={6} fill={EMBER} className="fg-anim fg-pulse" style={{ transformOrigin: `${q.x}px ${q.y}px` }} />
            <Label x={318} y={292}>
                nearest by meaning
            </Label>

            {/* the three chunks it pulls back */}
            {cards.map((y, i) => (
                <g key={y}>
                    <path d={`M${near[i][0]} ${near[i][1]} C 430 ${near[i][1]}, 440 ${y + 28}, 482 ${y + 28}`} {...wire} />
                    <Runner d={`M${near[i][0]} ${near[i][1]} C 430 ${near[i][1]}, 440 ${y + 28}, 482 ${y + 28}`} dur={2.6} delay={1.1 + i * 0.25} r={3} />
                    <rect x={482} y={y} width={124} height={56} rx={9} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.22} />
                    <rect x={482} y={y} width={124} height={56} rx={9} fill={EMBER} fillOpacity={0.12} stroke={EMBER} className="fg-anim mg-show" style={{ animationDelay: `${1.6 + i * 0.25}s` }} />
                    <Label x={494} y={y + 18} anchor="start" color={EMBER}>
                        [{i + 1}]
                    </Label>
                    <rect x={494} y={y + 26} width={96} height={4} rx={2} fill={INK} fillOpacity={0.3} />
                    <rect x={494} y={y + 36} width={70} height={4} rx={2} fill={INK} fillOpacity={0.2} />
                </g>
            ))}

            {/* the answer, with its sources */}
            <rect x={34} y={308} width={572} height={30} rx={9} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            <rect x={46} y={320} width={360} height={5} rx={2.5} fill={INK} fillOpacity={0.35} className="fg-anim mg-grow" style={{ transformOrigin: "46px 322px" }} />
            {[0, 1, 2].map((i) => (
                <g key={i} className="fg-anim mg-show" style={{ animationDelay: `${2.4 + i * 0.2}s` }}>
                    <rect x={500 + i * 32} y={314} width={24} height={18} rx={5} fill={EMBER} fillOpacity={0.18} stroke={EMBER} />
                    <Label x={512 + i * 32} y={326.5} color={EMBER}>
                        {i + 1}
                    </Label>
                </g>
            ))}
        </>
    );
}

function Agents() {
    const workers = [
        { x: 96, name: "search" },
        { x: 262, name: "code" },
        { x: 428, name: "write" },
    ];
    return (
        <>
            <Box x={262} y={34} w={116} h={44} text="planner" accent pulse />
            <Label x={320} y={24}>
                goal in
            </Label>
            {workers.map((w, i) => {
                const d = `M320 78 C 320 120, ${w.x + 58} 110, ${w.x + 58} 152`;
                return (
                    <g key={w.name}>
                        <path d={d} {...wire} />
                        <Runner d={d} dur={1.9} delay={i * 0.45} back />
                        <Box x={w.x} y={152} w={116} h={44} text={w.name} />
                        {/* each worker has its own tools */}
                        <path d={`M${w.x + 58} 196 V226`} {...wire} strokeDasharray="3 4" />
                        {[0, 1, 2].map((t) => (
                            <rect
                                key={t}
                                x={w.x + 22 + t * 26}
                                y={228}
                                width={20}
                                height={20}
                                rx={5}
                                fill={EMBER}
                                stroke={EMBER}
                                className="fg-anim fg-blink"
                                style={{ animationDelay: `${i * 0.5 + t * 0.6}s` }}
                            />
                        ))}
                        {[0, 1, 2].map((t) => (
                            <rect key={`o${t}`} x={w.x + 22 + t * 26} y={228} width={20} height={20} rx={5} fill="none" stroke={INK} strokeOpacity={0.3} />
                        ))}
                    </g>
                );
            })}
            <Label x={320} y={268}>
                tools
            </Label>

            {/* a person signs off before the result ships */}
            <path d="M378 56 H592 V120" {...wire} />
            <Runner d="M378 56 H592 V120" dur={3.2} delay={1.2} />
            <circle cx={592} cy={142} r={22} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.25} />
            <path d="M582 142 l7 7 l13 -15" fill="none" stroke={EMBER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} className="fg-anim fg-check" />
            <Label x={592} y={182}>
                human ok
            </Label>

            <rect x={34} y={308} width={572} height={30} rx={9} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            <Label x={50} y={327} anchor="start">
                result
            </Label>
            <rect x={110} y={320} width={480} height={5} rx={2.5} fill={EMBER} fillOpacity={0.75} className="fg-anim mg-grow" style={{ transformOrigin: "110px 322px" }} />
        </>
    );
}

function Harness() {
    const c = { x: 320, y: 156 };
    const tools = [
        { x: 56, y: 44, name: "files" },
        { x: 472, y: 44, name: "shell" },
        { x: 56, y: 228, name: "browser" },
        { x: 472, y: 228, name: "memory" },
    ];
    return (
        <>
            {/* the sandbox: everything the model does happens inside it */}
            <rect x={c.x - 82} y={c.y - 82} width={164} height={164} rx={26} fill="none" stroke={INK} strokeOpacity={0.22} strokeDasharray="7 6" className="fg-anim fg-spin" style={{ transformOrigin: `${c.x}px ${c.y}px` }} />
            <rect x={c.x - 58} y={c.y - 58} width={116} height={116} rx={20} fill="none" stroke={EMBER} strokeOpacity={0.6} className="fg-anim fg-spin-rev" style={{ transformOrigin: `${c.x}px ${c.y}px` }} />
            <circle cx={c.x} cy={c.y} r={32} fill={EMBER} fillOpacity={0.16} stroke={EMBER} className="fg-anim fg-pulse" style={{ transformOrigin: `${c.x}px ${c.y}px` }} />
            <Label x={c.x} y={c.y + 3.5} color={EMBER}>
                model
            </Label>
            <Label x={c.x} y={c.y + 104}>
                sandbox
            </Label>
            {tools.map((t, i) => {
                const tx = t.x + (t.x < c.x ? 112 : 0);
                const ty = t.y + 22;
                const d = `M${c.x + (t.x < c.x ? -34 : 34)} ${c.y + (t.y < c.y ? -14 : 14)} L${tx} ${ty}`;
                return (
                    <g key={t.name}>
                        <path d={d} {...wire} />
                        <Runner d={d} dur={1.7} delay={i * 0.55} back />
                        <Box x={t.x} y={t.y} w={112} h={44} text={t.name} />
                    </g>
                );
            })}

            {/* the context window fills as it works, then is compacted */}
            <Label x={34} y={305} anchor="start">
                context window
            </Label>
            <Label x={606} y={305} anchor="end" color={EMBER}>
                compact
            </Label>
            <rect x={34} y={314} width={572} height={14} rx={7} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            <rect x={36} y={316} width={568} height={10} rx={5} fill={EMBER} fillOpacity={0.8} className="fg-anim mg-context" style={{ transformOrigin: "36px 321px" }} />
        </>
    );
}

function Voice() {
    const bars = (x0: number, color: string, cls: string) => (
        <g className={`fg-anim ${cls}`}>
            {Array.from({ length: 9 }, (_, i) => {
                const h = [18, 34, 52, 30, 60, 38, 50, 26, 16][i];
                return (
                    <rect
                        key={i}
                        x={x0 + i * 10}
                        y={150 - h / 2}
                        width={5}
                        height={h}
                        rx={2.5}
                        fill={color}
                        className="fg-anim fg-bar"
                        style={{ transformOrigin: `${x0 + i * 10 + 2.5}px 150px`, animationDelay: `${(i % 4) * 0.17}s`, animationDuration: `${0.7 + (i % 3) * 0.2}s` }}
                    />
                );
            })}
        </g>
    );
    const steps = [
        { x: 174, name: "hear" },
        { x: 278, name: "think" },
        { x: 382, name: "speak" },
    ];
    return (
        <>
            {bars(34, INK, "mg-talk-a")}
            <Label x={76} y={206}>
                caller
            </Label>
            {bars(514, EMBER, "mg-talk-b")}
            <Label x={556} y={206} color={EMBER}>
                agent
            </Label>

            <path d="M128 150 H506" {...wire} strokeDasharray="3 5" className="fg-anim fg-dash" />
            <Runner d="M128 150 H506" dur={3.4} r={4} />
            {steps.map((s, i) => (
                <g key={s.name}>
                    <Box x={s.x} y={126} w={84} h={48} text={s.name} accent={i === 1} />
                    <Label x={s.x + 42} y={114}>
                        {["speech to text", "model", "text to speech"][i]}
                    </Label>
                </g>
            ))}

            {/* who holds the floor: the agent stops the moment the caller cuts in */}
            <Label x={34} y={262} anchor="start">
                turn taking
            </Label>
            <Label x={606} y={262} anchor="end" color={EMBER}>
                barge-in
            </Label>
            <rect x={34} y={272} width={572} height={66} rx={10} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            {[
                [48, 110],
                [300, 70],
                [470, 60],
            ].map(([x, w]) => (
                <rect key={x} x={x} y={284} width={w} height={14} rx={7} fill={INK} fillOpacity={0.45} />
            ))}
            {[
                [166, 124],
                [378, 86],
                [538, 54],
            ].map(([x, w]) => (
                <rect key={x} x={x} y={312} width={w} height={14} rx={7} fill={EMBER} fillOpacity={0.8} />
            ))}
            <path d="M470 278 V332" stroke={EMBER} strokeWidth={1.5} strokeDasharray="3 3" />
            <rect x={44} y={276} width={2} height={58} fill={INK} className="fg-anim mg-sweep" />
        </>
    );
}

function Serving() {
    const lanes = [118, 166, 214];
    return (
        <>
            <Label x={84} y={86}>
                requests
            </Label>
            {lanes.map((y, i) => (
                <g key={y}>
                    <path d={`M30 ${y} H150`} {...wire} strokeDasharray="3 5" />
                    <Runner d={`M30 ${y} H150`} dur={1.8} delay={i * 0.4} color={INK} />
                    <Runner d={`M30 ${y} H150`} dur={1.8} delay={i * 0.4 + 0.9} color={INK} />
                </g>
            ))}

            {/* the batcher groups waiting requests so one GPU pass serves several */}
            <rect x={150} y={96} width={104} height={140} rx={12} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.22} />
            <Label x={202} y={86}>
                batch
            </Label>
            {Array.from({ length: 8 }, (_, i) => (
                <g key={i}>
                    <rect x={166 + (i % 2) * 40} y={110 + Math.floor(i / 2) * 30} width={32} height={22} rx={5} fill="none" stroke={INK} strokeOpacity={0.25} />
                    <rect x={166 + (i % 2) * 40} y={110 + Math.floor(i / 2) * 30} width={32} height={22} rx={5} fill={EMBER} className="fg-anim fg-blink" style={{ animationDelay: `${i * 0.3}s` }} />
                </g>
            ))}
            <path d="M254 166 H306" {...wire} />
            <Runner d="M254 166 H306" dur={1.2} />

            <rect x={306} y={70} width={150} height={192} rx={14} fill="var(--surface-2)" stroke={EMBER} strokeOpacity={0.7} />
            <Label x={381} y={60} color={EMBER}>
                gpu
            </Label>
            {[0, 1, 2, 3].map((i) => (
                <g key={i}>
                    <rect x={324 + i * 30} y={90} width={20} height={152} rx={5} fill="none" stroke={INK} strokeOpacity={0.2} />
                    <rect
                        x={324 + i * 30}
                        y={90}
                        width={20}
                        height={152}
                        rx={5}
                        fill={EMBER}
                        fillOpacity={0.8}
                        className="fg-anim fg-fill"
                        style={{ transformOrigin: `${334 + i * 30}px 242px`, animationDelay: `${i * 0.35}s`, animationDuration: `${2 + i * 0.3}s` }}
                    />
                </g>
            ))}

            {/* tokens stream back as they are generated */}
            <Label x={548} y={86}>
                tokens out
            </Label>
            {lanes.map((y, i) =>
                [0, 1, 2].map((k) => (
                    <rect
                        key={`${y}-${k}`}
                        x={-7}
                        y={-3.5}
                        width={14}
                        height={7}
                        rx={3.5}
                        fill={EMBER}
                        className="fg-anim mg-move"
                        style={{ offsetPath: `path('M456 ${y} H612')`, animationDuration: "1.5s", animationDelay: `${i * 0.2 + k * 0.5}s` }}
                    />
                ))
            )}

            <Label x={34} y={305} anchor="start">
                throughput
            </Label>
            <rect x={34} y={314} width={572} height={14} rx={7} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            <rect x={36} y={316} width={568} height={10} rx={5} fill={EMBER} fillOpacity={0.8} className="fg-anim mg-grow" style={{ transformOrigin: "36px 321px" }} />
        </>
    );
}

function Quality() {
    const rows = [0, 1, 2, 3, 4];
    const fail = 3;
    return (
        <>
            <Label x={34} y={48} anchor="start">
                test cases
            </Label>
            {rows.map((i) => {
                const y = 62 + i * 42;
                const bad = i === fail;
                return (
                    <g key={i}>
                        <rect x={34} y={y} width={214} height={32} rx={8} fill="var(--surface-2)" stroke={bad ? BAD : INK} strokeOpacity={bad ? 0.7 : 0.2} />
                        <rect x={46} y={y + 10} width={[110, 90, 124, 100, 80][i]} height={4} rx={2} fill={INK} fillOpacity={0.35} />
                        <rect x={46} y={y + 19} width={[70, 100, 60, 84, 110][i]} height={4} rx={2} fill={INK} fillOpacity={0.2} />
                        {bad ? (
                            <path d={`M${220} ${y + 9} l12 14 M${232} ${y + 9} l-12 14`} stroke={BAD} strokeWidth={2.6} strokeLinecap="round" className="fg-anim mg-show" style={{ animationDelay: `${0.4 + i * 0.3}s` }} />
                        ) : (
                            <path
                                d={`M218 ${y + 16} l6 7 l12 -14`}
                                fill="none"
                                stroke={EMBER}
                                strokeWidth={2.6}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeDasharray={40}
                                className="fg-anim fg-check"
                                style={{ animationDelay: `${i * 0.3}s` }}
                            />
                        )}
                    </g>
                );
            })}

            {/* the score settles */}
            <path d="M300 214 A 74 74 0 0 1 448 214" fill="none" stroke={INK} strokeOpacity={0.2} strokeWidth={10} strokeLinecap="round" />
            <path d="M404 152 A 74 74 0 0 1 448 214" fill="none" stroke={EMBER} strokeWidth={10} strokeLinecap="round" />
            <path d="M374 214 V152" stroke={INK} strokeWidth={3} strokeLinecap="round" className="fg-anim fg-needle" style={{ transformOrigin: "374px 214px" }} />
            <circle cx={374} cy={214} r={7} fill={INK} />
            <Label x={374} y={242}>
                score
            </Label>

            {/* the trend over releases: the dip is the regression the tests caught */}
            <Label x={480} y={70} anchor="start">
                by release
            </Label>
            <rect x={480} y={80} width={126} height={96} rx={10} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            <path d="M490 124 H596" stroke={INK} strokeOpacity={0.35} strokeDasharray="3 4" />
            <path d="M492 150 L514 138 L536 120 L558 104 L574 142 L594 100" pathLength={1} fill="none" stroke={EMBER} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className="fg-anim mg-draw" style={{ animationDuration: "5s" }} />
            <circle cx={574} cy={142} r={5} fill="none" stroke={BAD} strokeWidth={2} className="fg-anim mg-show" style={{ animationDelay: "2s" }} />

            {/* nothing ships until the bar is cleared */}
            <rect x={300} y={282} width={306} height={50} rx={12} fill="var(--surface-2)" stroke={INK} strokeOpacity={0.2} />
            <Label x={316} y={311} anchor="start">
                release gate
            </Label>
            <g className="fg-anim mg-show" style={{ animationDelay: "2.6s" }}>
                <rect x={500} y={294} width={92} height={26} rx={13} fill={EMBER} />
                <text x={546} y={311} textAnchor="middle" fill="var(--on-ember)" style={{ ...label, fontWeight: 600 }}>
                    ship
                </text>
            </g>
        </>
    );
}

const SCENES: Record<string, () => ReactNode> = { retrieval: Retrieval, agents: Agents, harness: Harness, voice: Voice, serving: Serving, quality: Quality };

export default function FieldMotion({ id, className = "" }: { id: string; className?: string }) {
    const Scene = SCENES[id];
    if (!Scene) return null;
    return (
        <div
            aria-hidden="true"
            className={`relative aspect-video overflow-hidden rounded-3xl border border-fg/10 bg-surface bg-[radial-gradient(circle_at_center,color-mix(in_srgb,var(--fg)_5%,transparent)_1px,transparent_1px)] [background-size:20px_20px] ${className}`}
        >
            <svg viewBox="0 0 640 360" className="block h-full w-full" preserveAspectRatio="xMidYMid meet">
                <Scene />
            </svg>
        </div>
    );
}
