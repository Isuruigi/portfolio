// The X (formerly Twitter) logo, drawn to sit alongside the lucide icons: same 24x24 box, takes the
// current text colour, so it follows hover colours and both themes. lucide's own "Twitter" icon is
// the old bird.
import type { SVGProps } from "react";

export default function XLogo(props: SVGProps<SVGSVGElement>) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" {...props}>
            <path d="M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.34l4.38 5.79L17.75 3Zm-1.08 16.18h1.7L7.4 4.74H5.58l11.09 14.44Z" />
        </svg>
    );
}
