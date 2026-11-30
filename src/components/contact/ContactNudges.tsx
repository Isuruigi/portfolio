"use client";

// Two gentle coffee invites, each shown at most once per visit and never together. They lead with
// booking a time (when the booking page is set) and WhatsApp, and don't spell out an email address:
// - a small chip that slides in after the visitor has been reading for a while
// - a "before you go" card when they look like they're leaving: on desktop when the cursor heads for
//   the tab bar or close button, on phones when they flick back up the page after reading a good part
// Neither shows while the visitor is at the contact form or talking to Axon, and neither shows to
// automated browsers (add ?nudges=1 to the URL to see them anyway when testing).
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CalendarDays, Linkedin, MessageCircle, X } from "lucide-react";
import { BOOKING_URL, socials, whatsappLink } from "@/lib/socials";
import CoffeeCup from "@/components/contact/CoffeeCup";
import BookingQR from "@/components/contact/BookingQR";

const CHIP_AFTER_MS = 40_000;
const EXIT_AFTER_MS = 10_000; // don't greet someone with "before you go" in their first seconds
const linkedin = socials.find((s) => s.label === "LinkedIn")!;
const COFFEE_TEXT = "Hi Isuru, I came across your portfolio. Up for a coffee and a chat?";

const seen = (key: string) => {
    try {
        return sessionStorage.getItem(key) === "1";
    } catch {
        return false;
    }
};
const mark = (key: string) => {
    try {
        sessionStorage.setItem(key, "1");
    } catch {}
};

/** Somewhere a nudge would only get in the way */
function busy() {
    if (document.querySelector("[role=dialog]")) return true; // Axon's console, a photo, a note
    const contact = document.getElementById("contact")?.getBoundingClientRect();
    return !!contact && contact.top < innerHeight * 0.8 && contact.bottom > 0;
}

export default function ContactNudges() {
    const [chip, setChip] = useState(false);
    const [exit, setExit] = useState(false);
    const started = useRef(0);
    const cardRef = useRef<HTMLDivElement>(null);

    const showExit = useCallback(() => {
        if (seen("nudge-exit") || busy() || performance.now() - started.current < EXIT_AFTER_MS) return;
        mark("nudge-exit");
        setChip(false);
        setExit(true);
    }, []);

    useEffect(() => {
        const force = new URLSearchParams(location.search).get("nudges") === "1";
        if (navigator.webdriver && !force) return;
        started.current = force ? -EXIT_AFTER_MS : performance.now();

        // the chip, once, after a while of reading
        const chipTimer = setTimeout(
            () => {
                if (seen("nudge-chip") || seen("nudge-exit") || busy()) return;
                mark("nudge-chip");
                setChip(true);
            },
            force ? 1500 : CHIP_AFTER_MS,
        );

        // desktop: the cursor leaves through the top of the window
        const onOut = (e: MouseEvent) => {
            if (!e.relatedTarget && e.clientY <= 4) showExit();
        };
        // phones: a quick flick back up, by finger, after reading at least a third of the page. Only
        // scrolling right after a swipe counts, so tapping a nav link or "back to top" never does.
        let lastY = scrollY;
        let lastT = performance.now();
        let deepest = 0;
        let swiped = -Infinity;
        const onSwipe = () => (swiped = performance.now());
        const onScroll = () => {
            const now = performance.now();
            const y = scrollY;
            deepest = Math.max(deepest, y / Math.max(1, document.documentElement.scrollHeight - innerHeight));
            const speed = (y - lastY) / Math.max(1, now - lastT); // px per ms, negative going up
            const byFinger = now - swiped < 900; // a drag (taps never fire touchmove), or the glide after it
            if (byFinger && deepest > 0.33 && speed < -3.5) showExit();
            lastY = y;
            lastT = now;
        };
        document.addEventListener("mouseout", onOut);
        window.addEventListener("touchmove", onSwipe, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            clearTimeout(chipTimer);
            document.removeEventListener("mouseout", onOut);
            window.removeEventListener("touchmove", onSwipe);
            window.removeEventListener("scroll", onScroll);
        };
    }, [showExit]);

    // the chip steps aside on its own after a while, and whenever the visitor reaches the form
    useEffect(() => {
        if (!chip) return;
        const t = setTimeout(() => setChip(false), 20_000);
        const onScroll = () => busy() && setChip(false);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            clearTimeout(t);
            window.removeEventListener("scroll", onScroll);
        };
    }, [chip]);

    // the exit card: Escape closes, focus moves into it and back
    useEffect(() => {
        if (!exit) return;
        const back = document.activeElement as HTMLElement | null;
        cardRef.current?.focus();
        const esc = (e: KeyboardEvent) => e.key === "Escape" && setExit(false);
        document.addEventListener("keydown", esc);
        return () => {
            document.removeEventListener("keydown", esc);
            back?.focus?.({ preventScroll: true });
        };
    }, [exit]);

    const toContact = () => {
        setExit(false);
        setChip(false);
        document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    };

    return (
        <>
            <AnimatePresence>
                {chip && (
                    <motion.aside
                        aria-label="Coffee invite"
                        initial={{ opacity: 0, y: 30, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 380, damping: 24 }}
                        className="fixed bottom-4 left-4 z-[55] w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-fg/10 bg-surface/95 p-4 text-ink shadow-[0_20px_60px_-24px_rgba(0,0,0,0.55)] backdrop-blur"
                    >
                        <button
                            type="button"
                            onClick={() => setChip(false)}
                            aria-label="Dismiss"
                            className="absolute right-2.5 top-2.5 grid h-7 w-7 cursor-pointer place-items-center rounded-full text-ash hover:bg-fg/10 hover:text-ink"
                        >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <div className="flex items-center gap-3 pr-6">
                            <CoffeeCup size={40} />
                            <div>
                                <p className="text-[14px] font-medium leading-snug">Fancy a virtual coffee?</p>
                                <p className="mt-0.5 text-[12.5px] leading-snug text-ash">Happy to chat about AI, ideas or your next build.</p>
                            </div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                            {BOOKING_URL && (
                                <a
                                    href={BOOKING_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-ember px-2.5 py-1.5 text-[12.5px] font-medium text-on-ember transition-opacity hover:opacity-90"
                                >
                                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                                    Book a time
                                </a>
                            )}
                            <a
                                href={whatsappLink(COFFEE_TEXT)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] transition-colors ${BOOKING_URL ? "border border-fg/15 hover:border-ember/60" : "bg-ember font-medium text-on-ember hover:opacity-90"}`}
                            >
                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                WhatsApp
                            </a>
                            <a
                                href={linkedin.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-fg/15 px-2.5 py-1.5 text-[12.5px] transition-colors hover:border-ember/60"
                            >
                                <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                                LinkedIn
                            </a>
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {exit && (
                    <motion.div
                        className="fixed inset-0 z-[85] flex items-end justify-center bg-black/55 p-3 backdrop-blur-[3px] sm:items-center"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={(e) => e.target === e.currentTarget && setExit(false)}
                    >
                        <motion.div
                            ref={cardRef}
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="exit-title"
                            tabIndex={-1}
                            initial={{ opacity: 0, y: 40, scale: 0.86 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 24, scale: 0.94 }}
                            transition={{ type: "spring", stiffness: 340, damping: 20 }}
                            className="relative w-full max-w-[26rem] overflow-hidden rounded-3xl border border-fg/10 bg-surface p-6 text-ink outline-none shadow-[0_30px_90px_-30px_rgba(0,0,0,0.7)]"
                        >
                            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-ember/20 blur-3xl" />
                            <button
                                type="button"
                                onClick={() => setExit(false)}
                                aria-label="Close"
                                className="absolute right-3 top-3 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-ash hover:bg-fg/10 hover:text-ink"
                            >
                                <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <div className="flex items-start gap-4">
                                <CoffeeCup size={60} className="mt-1 shrink-0" />
                                <div className="min-w-0">
                                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ember">Before you go</p>
                                    <h2 id="exit-title" className="mt-1.5 font-display text-[1.7rem] font-light leading-tight tracking-[-0.02em]">
                                        Coffee sometime?
                                    </h2>
                                </div>
                            </div>
                            <p className="mt-3 text-[14px] leading-relaxed text-ash">
                                {BOOKING_URL
                                    ? "If something here sparked an idea, pick a time that suits you and we'll talk it over a coffee, in Colombo or online."
                                    : "If something here sparked an idea, say hi and we'll find a time to talk it over a coffee, in Colombo or online."}
                            </p>
                            {BOOKING_URL && (
                                <div className="mt-4 hidden items-center gap-4 rounded-2xl border border-fg/10 bg-fg/[0.03] p-3 sm:flex">
                                    <BookingQR size={96} />
                                    <p className="text-[13px] leading-relaxed text-ash">
                                        <span className="block font-medium text-ink">Scan to book from your phone</span>
                                        Times show in your own time zone.
                                    </p>
                                </div>
                            )}
                            <div className={`mt-4 grid gap-2 ${BOOKING_URL ? "grid-cols-2" : "grid-cols-1"}`}>
                                {BOOKING_URL && (
                                    <a
                                        href={BOOKING_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors bg-ember text-on-ember hover:opacity-90"
                                    >
                                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                                        Book a time
                                    </a>
                                )}
                                <a
                                    href={whatsappLink(COFFEE_TEXT)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors ${BOOKING_URL ? "border border-fg/15 hover:border-ember/60" : "bg-ember text-on-ember hover:opacity-90"}`}
                                >
                                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                                    WhatsApp
                                </a>
                            </div>
                            <div className="mt-3 flex items-center justify-center gap-4 text-[13px] text-ash">
                                <a
                                    href={linkedin.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
                                >
                                    <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                                    LinkedIn
                                </a>
                                <span aria-hidden="true">·</span>
                                <button
                                    type="button"
                                    onClick={toContact}
                                    className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-ink"
                                >
                                    Contact form
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
