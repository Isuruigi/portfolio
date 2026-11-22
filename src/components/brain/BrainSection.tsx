"use client";

// The second brain's frame at the top of the field guide. The brain itself (graph, Astryx controls,
// note vectors) loads only when the reader scrolls near it, so the rest of the page stays light.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { NOTES_COUNT, LINKS_COUNT, GROUPS_COUNT } from "@/lib/data/brain/counts";
import DecodeText from "@/components/sections/DecodeText";

const SecondBrain = dynamic(() => import("@/components/brain/SecondBrain"), {
    ssr: false,
    loading: () => <BrainPlaceholder />,
});

function BrainPlaceholder() {
    return (
        <div className="grid h-[640px] place-items-center rounded-2xl border border-fg/10 bg-surface" aria-hidden="true">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ash">Opening the vault…</span>
        </div>
    );
}

export default function BrainSection() {
    const ref = useRef<HTMLDivElement>(null);
    const [near, setNear] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(
            ([e]) => {
                if (e.isIntersecting) {
                    setNear(true);
                    io.disconnect();
                }
            },
            { rootMargin: "800px 0px" },
        );
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <div
            id="brain"
            ref={ref}
            className="scroll-mt-20 rounded-3xl border border-fg/10 bg-[radial-gradient(ellipse_at_top_left,rgba(143,134,234,0.10),transparent_55%)] p-4 sm:p-6"
        >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ember">The second brain</p>
                    <DecodeText
                        as="h3"
                        text="What an AI engineer keeps in their head, in 2026"
                        className="mt-2 font-display text-[clamp(1.6rem,3vw,2.3rem)] font-light leading-[1.05] tracking-[-0.03em]"
                    />
                    <p className="mt-2 max-w-[40rem] text-[15px] leading-relaxed text-ash">
                        My notes on the field, from context and harness engineering to evals, data and vision, linked the way I think about them. Each note says
                        what changed recently and ends with a project you can build.
                    </p>
                </div>
                <dl className="flex gap-6 font-mono">
                    {[
                        [NOTES_COUNT, "notes"],
                        [LINKS_COUNT, "links"],
                        [GROUPS_COUNT, "topics"],
                    ].map(([n, l]) => (
                        <div key={l}>
                            <dt className="sr-only">{l}</dt>
                            <dd>
                                <span className="block text-2xl text-ink">{n}</span>
                                <span className="text-[10.5px] uppercase tracking-[0.12em] text-ash">{l}</span>
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
            {near ? <SecondBrain /> : <BrainPlaceholder />}
        </div>
    );
}
