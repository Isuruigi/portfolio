// My pick of the week in the newsroom: one or two pieces I chose, with a line on why they matter
// and one thing to try. Written by me, never generated. The newest pick goes first; the newsroom
// shows the first entry large and the next two as "earlier picks".
//
// To add a pick, put a new entry at the top:
//   date     the day you picked it, YYYY-MM-DD
//   title    the piece's title, as its author wrote it
//   link     the piece itself
//   source   who wrote or published it
//   take     one or two sentences: why it matters to people building with AI
//   tryThis  optional: one concrete thing a reader can do this week

export interface Pick {
    date: string;
    title: string;
    link: string;
    source: string;
    take: string;
    tryThis?: string;
}

export const picks: Pick[] = [
    {
        date: "2026-12-08",
        title: "Your LinkedIn Data Knows More About You Than You Think. Here's How to Use It.",
        link: "https://www.saadmaz.com/blog/linkedin-data-personal-brand-ai-content-strategy",
        source: "Saad Mazhar",
        take: "A personal brand comes from patterns in your real work, not from chasing trends. I like the method: give AI your own LinkedIn data, your experience and your post numbers, and let it connect the dots without inventing anything.",
        tryThis: "Download your LinkedIn data before 20 December, when LinkedIn removes some connection details from the export.",
    },
];
