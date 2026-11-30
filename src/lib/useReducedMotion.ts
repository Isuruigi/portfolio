"use client";

// Whether the visitor asked for reduced motion, safe to use while the page hydrates. framer-motion's
// own useReducedMotion returns the real setting on the first browser render, which no longer matches
// the server's HTML and makes React throw a hydration error (#418) for those visitors. This reads the
// server's answer (false) while hydrating and switches to the real one straight after.
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
    const mq = window.matchMedia(QUERY);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
}

export function useReducedMotion() {
    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(QUERY).matches,
        () => false,
    );
}
