// A coffee cup with steam curling up from it: the mark for the coffee invite. Pure SVG and CSS; the
// steam drifts only for visitors who haven't asked for reduced motion.
export default function CoffeeCup({ size = 56, className = "" }: { size?: number; className?: string }) {
    return (
        <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className={`coffee-cup overflow-visible ${className}`}>
            {/* steam */}
            {[22, 31, 40].map((x, i) => (
                <path
                    key={x}
                    d={`M${x} 26 c -4 -5, 4 -9, 0 -14 s 4 -9, 0 -12`}
                    fill="none"
                    stroke="var(--ember)"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    className="coffee-steam"
                    style={{ animationDelay: `${i * 0.55}s` }}
                />
            ))}
            {/* cup, coffee and handle */}
            <path d="M12 30 H52 V42 a14 14 0 0 1 -14 14 H26 a14 14 0 0 1 -14 -14 Z" fill="var(--ember)" fillOpacity={0.14} stroke="var(--ember)" strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M15 33 H49" stroke="var(--ember)" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
            <path d="M52 34 h3 a6 6 0 0 1 0 12 h-4" fill="none" stroke="var(--ember)" strokeWidth={2.4} strokeLinecap="round" />
            <path d="M8 60 H56" stroke="var(--ink)" strokeOpacity={0.25} strokeWidth={2} strokeLinecap="round" />
        </svg>
    );
}
