// The second brain: AI/ML engineering concepts as linked notes, the way an engineer keeps them in
// Obsidian. notes.json holds the notes (summary, what's new, key ideas, links, tools, a project to
// build, references); vectors.json holds each note's meaning as an embedding (scripts/build-brain.mjs),
// so the site can search the notes by meaning.
import NOTES from "./notes.json";
import VECTORS from "./vectors.json";

export type BrainGroup = "foundations" | "context" | "agents" | "retrieval" | "voice" | "serving" | "evals" | "data" | "vision";

export interface BrainNote {
    id: string;
    title: string;
    group: BrainGroup;
    summary: string;
    now: string;
    keyIdeas: string[];
    links: string[];
    tools: string[];
    brief: { title: string; level: "starter" | "intermediate" | "advanced"; goal: string; data: string; steps: string[]; doneWhen: string };
    refs: { title: string; url: string }[];
}

/** Clusters of the graph, in reading order, with the field-guide chapter each belongs to */
export const BRAIN_GROUPS: { id: BrainGroup; label: string; color: string; chapter?: string; badge: string }[] = [
    { id: "foundations", label: "Foundations", color: "#a3a0b0", badge: "neutral" },
    { id: "context", label: "Context and harness", color: "#fca50a", chapter: "harness", badge: "orange" },
    { id: "agents", label: "Agents", color: "#e8603c", chapter: "agents", badge: "pink" },
    { id: "retrieval", label: "Retrieval", color: "#8f86ea", chapter: "retrieval", badge: "purple" },
    { id: "voice", label: "Voice", color: "#e06b9a", chapter: "voice", badge: "pink" },
    { id: "serving", label: "Serving and training", color: "#2bb58a", chapter: "serving", badge: "green" },
    { id: "evals", label: "Evals and ops", color: "#d39a2a", chapter: "quality", badge: "warning" },
    { id: "data", label: "Data", color: "#4d9de6", badge: "blue" },
    { id: "vision", label: "Computer vision", color: "#7cb342", badge: "cyan" },
];

export const NOTES_LIST = (NOTES as BrainNote[]).filter((n) => BRAIN_GROUPS.some((g) => g.id === n.group));
export const NOTE_BY_ID = new Map(NOTES_LIST.map((n) => [n.id, n]));
export const groupOf = (id: BrainGroup) => BRAIN_GROUPS.find((g) => g.id === id)!;

/** Undirected links, deduplicated, only between notes that exist */
export const BRAIN_LINKS: { source: string; target: string }[] = (() => {
    const seen = new Set<string>();
    const out: { source: string; target: string }[] = [];
    for (const n of NOTES_LIST)
        for (const l of n.links) {
            if (!NOTE_BY_ID.has(l) || l === n.id) continue;
            const key = [n.id, l].sort().join("|");
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ source: n.id, target: l });
        }
    return out;
})();

/** Each note's embedding, decoded from int8 base64 back to a unit vector */
const VECS = new Map<string, Float32Array>();
function vecOf(id: string) {
    if (VECS.has(id)) return VECS.get(id)!;
    const b64 = (VECTORS as { notes: Record<string, { v: string }> }).notes[id]?.v;
    if (!b64) return null;
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const v = Float32Array.from(new Int8Array(bytes.buffer), (x) => x / 127);
    VECS.set(id, v);
    return v;
}

/** Unpack every note's vector ahead of time, so a search only pays for the comparison */
export function warmVectors() {
    for (const n of NOTES_LIST) vecOf(n.id);
}

/** Notes ranked by cosine similarity to a query vector */
export function nearestNotes(query: number[], k = 6) {
    const qn = Math.hypot(...query) || 1;
    const scored: { id: string; score: number }[] = [];
    for (const n of NOTES_LIST) {
        const v = vecOf(n.id);
        if (!v) continue;
        let dot = 0;
        let vn = 0;
        for (let i = 0; i < v.length; i++) {
            dot += v[i] * query[i];
            vn += v[i] * v[i];
        }
        scored.push({ id: n.id, score: dot / (qn * Math.sqrt(vn || 1)) });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, k);
}

/** Fallback when meaning search is unavailable: rank by shared words */
export function keywordNotes(text: string, k = 6) {
    const words = text.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
    if (!words.length) return [];
    return NOTES_LIST.map((n) => {
        const hay = `${n.title} ${n.summary} ${n.keyIdeas.join(" ")} ${n.tools.join(" ")}`.toLowerCase();
        const score = words.reduce((s, w) => s + (hay.includes(w) ? (n.title.toLowerCase().includes(w) ? 3 : 1) : 0), 0);
        return { id: n.id, score };
    })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
}
