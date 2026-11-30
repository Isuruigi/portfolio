"use client";

// The email button in the navigation: always there, one click copies the address, and a small
// card offers to open a mail app instead.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Mail } from "lucide-react";
import { EMAIL } from "@/lib/socials";

export async function copyEmail() {
    try {
        await navigator.clipboard.writeText(EMAIL);
        return true;
    } catch {
        return false;
    }
}

export default function EmailButton() {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const boxRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const t = setTimeout(() => setOpen(false), 4500);
        const away = (e: PointerEvent) => !boxRef.current?.contains(e.target as Node) && setOpen(false);
        const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
        document.addEventListener("pointerdown", away);
        document.addEventListener("keydown", esc);
        return () => {
            clearTimeout(t);
            document.removeEventListener("pointerdown", away);
            document.removeEventListener("keydown", esc);
        };
    }, [open]);

    return (
        <div ref={boxRef} className="relative">
            <button
                type="button"
                onClick={async () => {
                    setCopied(await copyEmail());
                    setOpen(true);
                }}
                aria-label={`Email: ${EMAIL} (copies the address)`}
                title={EMAIL}
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-border text-foreground transition-colors hover:border-ember/60 hover:text-ember focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
                <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <AnimatePresence>
                {open && (
                    <motion.div
                        role="status"
                        initial={{ opacity: 0, y: -6, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ type: "spring", stiffness: 480, damping: 28 }}
                        className="absolute right-0 top-full z-[60] mt-2 w-64 origin-top-right rounded-2xl border border-fg/10 bg-surface p-3.5 text-ink shadow-[0_18px_50px_-20px_rgba(0,0,0,0.5)]"
                    >
                        <p className="flex items-center gap-1.5 text-[12.5px] text-ash">
                            {copied && <Check className="h-3.5 w-3.5 text-ember" aria-hidden="true" />}
                            {copied ? "Copied to your clipboard" : "Email me at"}
                        </p>
                        <p className="mt-1 break-all font-mono text-[13px]">{EMAIL}</p>
                        <a
                            href={`mailto:${EMAIL}`}
                            className="mt-3 block rounded-lg bg-ember px-3 py-2 text-center text-[13px] font-medium text-on-ember transition-opacity hover:opacity-90"
                        >
                            Write an email
                        </a>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
