"use client";

// "In the room": teaching, labs and events as a drifting photo mosaic. The columns slide past each
// other at different speeds as you scroll, captions rise on hover, and any photo opens full screen
// with arrows, keyboard and swipe. Photos live in src/lib/data/gallery.ts; adding one is one line.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { GALLERY, type GalleryPhoto } from "@/lib/data/gallery";
import { useReducedMotion } from "@/lib/useReducedMotion";

// how many columns the mosaic has at this width (phones 2, tablets 2, desktop 3)
const WIDE = "(min-width: 1024px)";
const subscribeWide = (cb: () => void) => {
    const mq = matchMedia(WIDE);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};

/** Deal photos into columns, each to the currently shortest one, so the columns end level */
function balance(photos: GalleryPhoto[], cols: number) {
    const out: { photo: GalleryPhoto; index: number }[][] = Array.from({ length: cols }, () => []);
    const heights = new Array(cols).fill(0);
    photos.forEach((photo, index) => {
        const c = heights.indexOf(Math.min(...heights));
        out[c].push({ photo, index });
        heights[c] += photo.height / photo.width;
    });
    return out;
}

function Column({ items, y, onOpen }: { items: { photo: GalleryPhoto; index: number }[]; y: MotionValue<number> | 0; onOpen: (i: number) => void }) {
    return (
        <motion.div style={{ y }} className="flex flex-col gap-4 md:gap-6">
            {items.map(({ photo, index }) => (
                <button
                    key={photo.src}
                    type="button"
                    onClick={() => onOpen(index)}
                    aria-label={`Open photo: ${photo.caption}`}
                    className="group relative block cursor-zoom-in overflow-hidden rounded-2xl border border-fg/10 bg-surface text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ember"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        loading="lazy"
                        decoding="async"
                        className="block h-auto w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2 py-0.5 font-mono text-[10.5px] text-white/90 backdrop-blur">
                        {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                        aria-hidden="true"
                        className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-black/45 text-white/90 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100"
                    >
                        <Expand className="h-3.5 w-3.5" />
                    </span>
                    {/* the caption rises on hover; on touch screens it is always shown */}
                    <span className="absolute inset-x-0 bottom-0 translate-y-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pb-3.5 pt-10 text-white transition-transform duration-500 [@media(hover:hover)]:translate-y-full [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-focus-visible:translate-y-0">
                        <span className="block text-[14px] font-medium leading-snug">{photo.caption}</span>
                        {photo.date && <span className="mt-0.5 block font-mono text-[11px] text-white/70">{photo.date}</span>}
                    </span>
                </button>
            ))}
        </motion.div>
    );
}

function Viewer({ index, onClose, onStep }: { index: number; onClose: () => void; onStep: (d: number) => void }) {
    const photo = GALLERY[index];
    const closeRef = useRef<HTMLButtonElement>(null);
    const swipe = useRef<number | null>(null);

    useEffect(() => {
        const back = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowRight") onStep(1);
            else if (e.key === "ArrowLeft") onStep(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
            back?.focus?.({ preventScroll: true });
        };
    }, [onClose, onStep]);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={`Photo ${index + 1} of ${GALLERY.length}: ${photo.caption}`}
            className="stay-dark fixed inset-0 z-[80] flex flex-col bg-black/92 backdrop-blur-sm"
            onPointerDown={(e) => (swipe.current = e.clientX)}
            onPointerUp={(e) => {
                if (swipe.current === null) return;
                const dx = e.clientX - swipe.current;
                swipe.current = null;
                if (Math.abs(dx) > 50) onStep(dx < 0 ? 1 : -1);
            }}
        >
            <div className="flex items-center justify-between px-4 py-3 text-white/80 sm:px-6">
                <p className="font-mono text-[12px]">
                    {String(index + 1).padStart(2, "0")} <span className="text-white/45">/ {String(GALLERY.length).padStart(2, "0")}</span>
                </p>
                <button
                    ref={closeRef}
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-white/85 hover:bg-white/10 hover:text-white"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16" onClick={(e) => e.target === e.currentTarget && onClose()}>
                <motion.img
                    key={photo.src}
                    src={photo.src}
                    alt={photo.alt}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="max-h-full max-w-full select-none rounded-xl object-contain"
                    draggable={false}
                />
                {GALLERY.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => onStep(-1)}
                            aria-label="Previous photo"
                            className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:grid"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => onStep(1)}
                            aria-label="Next photo"
                            className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:grid"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </>
                )}
            </div>
            <div className="px-4 pb-6 pt-3 text-center text-white sm:px-6">
                <p className="text-[15px] font-medium">{photo.caption}</p>
                {photo.date && <p className="mt-0.5 font-mono text-[11.5px] text-white/60">{photo.date}</p>}
                <p className="mt-2 text-[11.5px] text-white/45 sm:hidden">Swipe for more</p>
            </div>
        </div>
    );
}

export default function InTheRoom() {
    const ref = useRef<HTMLDivElement>(null);
    const reduce = useReducedMotion();
    const wide = useSyncExternalStore(subscribeWide, () => matchMedia(WIDE).matches, () => true);
    const cols = wide ? 3 : 2;
    const columns = useMemo(() => balance(GALLERY, cols), [cols]);
    const [open, setOpen] = useState<number | null>(null);

    // the columns drift against each other while the section scrolls past
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
    const drift = [useTransform(scrollYProgress, [0, 1], [60, -60]), useTransform(scrollYProgress, [0, 1], [-50, 70]), useTransform(scrollYProgress, [0, 1], [90, -40])];
    const still = reduce || !wide;

    const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + GALLERY.length) % GALLERY.length)), []);
    const close = useCallback(() => setOpen(null), []);

    return (
        <section id="teaching" className="scroll-mt-16 overflow-hidden bg-void py-28 text-ink">
            <div className="mx-auto max-w-[1280px] px-5 lg:px-10">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h2 className="font-display text-[clamp(2.4rem,5vw,4rem)] font-light leading-[1] tracking-[-0.04em]">In the room</h2>
                        <p className="mt-5 max-w-[36rem] text-lg leading-relaxed text-ash">
                            Saturdays in the lab with the Buildr Labs Agentic AI Bootcamp, and the events in between.
                        </p>
                    </div>
                    <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-ash">
                        <span className="text-ember">{String(GALLERY.length).padStart(2, "0")}</span> moments · tap one to open
                    </p>
                </div>

                <div ref={ref} className="mt-14 grid gap-4 md:gap-6" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                    {columns.map((items, c) => (
                        <Column key={c} items={items} y={still ? 0 : drift[c % drift.length]} onOpen={setOpen} />
                    ))}
                </div>
            </div>
            {open !== null && <Viewer index={open} onClose={close} onStep={step} />}
        </section>
    );
}
