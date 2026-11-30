"use client";

// A QR code for the booking page, so someone on a laptop can pick a time from their phone. Drawn as
// an SVG in the site's ink colour; the qrcode library loads only when this is shown.
import { useEffect, useState } from "react";
import { BOOKING_URL } from "@/lib/socials";

export default function BookingQR({ size = 112, className = "" }: { size?: number; className?: string }) {
    const [svg, setSvg] = useState("");

    useEffect(() => {
        if (!BOOKING_URL) return;
        let alive = true;
        import("qrcode").then((QR) =>
            QR.toString(BOOKING_URL, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#0000" } }).then((out) => {
                // paint the modules with the page's ink colour so it follows light and dark
                if (alive) setSvg(out.replace(/stroke="#000000"/g, 'stroke="currentColor"').replace(/fill="#000000"/g, 'fill="currentColor"'));
            })
        );
        return () => {
            alive = false;
        };
    }, []);

    if (!BOOKING_URL) return null;
    return (
        <div
            role="img"
            aria-label="QR code that opens the booking page"
            className={`shrink-0 rounded-xl bg-white p-2 text-[#15121d] ${className}`}
            style={{ width: size, height: size }}
            dangerouslySetInnerHTML={{ __html: svg }}
        />
    );
}
