import type { ComponentType, SVGProps } from "react";
import { BookOpen, Github, Linkedin } from "lucide-react";
import XLogo from "@/components/XLogo";

// One list of profiles, used by the hero, About, Contact and the footer
export interface Social {
    label: string;
    handle: string;
    href: string;
    icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const socials: Social[] = [
    { label: "LinkedIn", handle: "in/isuruig", href: "https://www.linkedin.com/in/isuruig", icon: Linkedin },
    { label: "GitHub", handle: "Isuruigi", href: "https://github.com/Isuruigi", icon: Github },
    { label: "X", handle: "@Isuru_ig", href: "https://x.com/Isuru_ig", icon: XLogo },
    { label: "Medium", handle: "@isuruig", href: "https://medium.com/@isuruig", icon: BookOpen },
];

/** The public contact email, shown in the nav, the contact nudges and the contact section */
export const EMAIL = "isuruigic@gmail.com";

/** WhatsApp chat with the public contact number, with an optional message already typed in */
export const WHATSAPP_NUMBER = "94770500424";
export const whatsappLink = (text?: string) => `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/**
 * The Google Calendar booking page (an appointment schedule on isuruigic@gmail.com). Every "Book a
 * time" button and the booking QR code point here. NEXT_PUBLIC_BOOKING_URL overrides it; set this to ""
 * to hide booking everywhere and lead with WhatsApp instead.
 */
export const BOOKING_URL = process.env.NEXT_PUBLIC_BOOKING_URL || "https://calendar.app.google/kL5Ys8kpS2hUWxk5A";
