"use client";

// Text that resolves out of scrambled symbols, left to right, the first time it comes into view, and
// again whenever the text itself changes (a new note opening). The real text stays in the page (in a
// transparent copy that holds the layout and is what screen readers and search engines read); the
// scramble is drawn over it, so nothing reflows. Visitors who ask for reduced motion get plain text.
import { useEffect, useRef } from "react";

const GLYPHS = "#%&/\\<>_;:=+*[]01";
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type Tag = "span" | "h2" | "h3" | "p";

export default function DecodeText({ text, as: Tag = "span", id, className, ms }: { text: string; as?: Tag; id?: string; className?: string; ms?: number }) {
    const outRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const out = outRef.current;
        if (!out) return;
        out.textContent = text;
        if (matchMedia(MOTION_QUERY).matches) return;
        // phones get a shorter, lighter decode
        const phone = matchMedia("(max-width: 640px)").matches;
        const dur = ms ?? Math.min(phone ? 520 : 900, 260 + text.length * (phone ? 12 : 20));
        const scramble = (p: number) => {
            let s = "";
            for (let i = 0; i < text.length; i++) {
                const c = text[i];
                s += c === " " || i / text.length < p ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
            }
            return s;
        };
        let raf = 0;
        let start = 0;
        let last = 0;
        const tick = (now: number) => {
            if (!start) start = now;
            const p = Math.min(1, (now - start) / dur);
            // fresh symbols every ~45 ms reads as flicker, not noise
            if (p >= 1 || now - last > 45) {
                out.textContent = p >= 1 ? text : scramble(p);
                last = now;
            }
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        const io = new IntersectionObserver(
            ([e]) => {
                if (!e.isIntersecting) return;
                io.disconnect();
                out.textContent = scramble(0);
                raf = requestAnimationFrame(tick);
            },
            { threshold: 0.3 },
        );
        io.observe(out);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
            out.textContent = text;
        };
    }, [text, ms]);

    return (
        <Tag id={id} className={`relative ${className ?? ""}`}>
            <span style={{ color: "transparent" }}>{text}</span>
            <span ref={outRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
                {text}
            </span>
        </Tag>
    );
}
