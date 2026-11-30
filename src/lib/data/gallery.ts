// Photos for the "In the room" gallery: teaching, labs and events.
//
// To add a photo: put a .webp in public/assets/room (about 1600px on the long side), then add a line
// below with its size. The gallery balances itself across columns, so order is just reading order.
// Captions describe only what the photo shows; event names come from the album and banners in shot.

export interface GalleryPhoto {
    src: string;
    alt: string;
    caption: string;
    /** Shown under the caption; leave empty when unknown */
    date?: string;
    width: number;
    height: number;
}

export const GALLERY: GalleryPhoto[] = [
    {
        src: "/assets/room/lab-helping.webp",
        alt: "Isuru standing beside learners at their laptops during a lab session",
        caption: "Unblocking learners at their laptops, Agentic AI Bootcamp",
        date: "31 Oct 2026",
        width: 901,
        height: 1600,
    },
    {
        src: "/assets/room/lab-wide.webp",
        alt: "Isuru presenting at a standing table to a room of learners working on laptops, code projected on the wall",
        caption: "Saturday lab, Buildr Labs",
        date: "31 Oct 2026",
        width: 1600,
        height: 901,
    },
    {
        src: "/assets/room/techfest-stage.webp",
        alt: "Standing in front of large lit letters in a hall, with the TechFest Sri Lanka stage and screens behind",
        caption: "TechFest Sri Lanka 2026",
        date: "21 Nov 2026",
        width: 901,
        height: 1600,
    },
    {
        src: "/assets/room/techfest-crew.webp",
        alt: "A selfie of four people smiling in front of a brick wall, two in navy Zuu Crew polo shirts",
        caption: "TechFest Sri Lanka 2026",
        date: "21 Nov 2026",
        width: 1600,
        height: 901,
    },
    {
        src: "/assets/room/buildr-boardroom.webp",
        alt: "A small group at a long wooden boardroom table with laptops, discussing a slide on a wall screen",
        caption: "Week 6: vector databases and better retrieval, Agentic AI Bootcamp",
        width: 901,
        height: 1600,
    },
    {
        src: "/assets/room/lab-boardroom-nov.webp",
        alt: "Learners with laptops around a long boardroom table, code on the wall screen and a retrieval pipeline sketched on the whiteboard",
        caption: "Saturday lab in the boardroom, Buildr Labs",
        date: "14 Nov 2026",
        width: 1600,
        height: 901,
    },
    {
        src: "/assets/room/build-with-ai-2026.webp",
        alt: "Group photo of attendees beside a large Google logo and a Buildr Labs banner",
        caption: "Build with AI 2026, Colombo",
        date: "25 Jul 2026",
        width: 1600,
        height: 901,
    },
    {
        src: "/assets/room/techfest-courtyard.webp",
        alt: "A group selfie of eight people smiling in a brick courtyard",
        caption: "TechFest Sri Lanka 2026",
        width: 1600,
        height: 1200,
    },
    {
        src: "/assets/room/lab-demo.webp",
        alt: "Two people at a standing table with a laptop, a cloud console projected large on the wall behind them",
        caption: "A live cloud setup walkthrough, Buildr Labs",
        width: 901,
        height: 1600,
    },
    {
        src: "/assets/room/techfest-desk.webp",
        alt: "Seated at a desk covered with stickers and booklets, checking a phone, with a TechFest Sri Lanka 2026 banner along the bottom of the photo",
        caption: "TechFest Sri Lanka 2026",
        width: 1600,
        height: 1066,
    },
    {
        src: "/assets/room/meetup-oct.webp",
        alt: "A large group of meetup attendees with lanyards posing in a colourful room under hanging plants",
        caption: "Community meetup, October",
        width: 1600,
        height: 739,
    },
];
