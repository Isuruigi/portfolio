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
        src: "/assets/room/buildr-boardroom.webp",
        alt: "A small group at a long wooden boardroom table with laptops, discussing a slide on a wall screen",
        caption: "Week 6: vector databases and better retrieval, Agentic AI Bootcamp",
        width: 901,
        height: 1600,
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
        src: "/assets/room/lab-demo.webp",
        alt: "Two people at a standing table with a laptop, a cloud console projected large on the wall behind them",
        caption: "A live cloud setup walkthrough, Buildr Labs",
        width: 901,
        height: 1600,
    },
    {
        src: "/assets/room/meetup-oct.webp",
        alt: "A large group of meetup attendees with lanyards posing in a colourful room under hanging plants",
        caption: "Community meetup, October",
        width: 1600,
        height: 739,
    },
];
