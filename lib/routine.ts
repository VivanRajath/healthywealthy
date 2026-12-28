/*
  The club's fixed morning routine, as given by the club (India time). Yoga and Meditation run every
  day; at 6:15 members pick one of four sessions and book it. Bookable sessions link to their class
  page; the live times, Meet links and pauses still come from the Google Sheet.
*/
export type RoutineStep = { from: string; to?: string; title: string; text: string; picks?: { slug: string; name: string }[]; slug?: string };

export const routine: RoutineStep[] = [
  { from: "5:00", title: "Wake up", text: "Up with the club, at the same time every day." },
  { from: "5:00", to: "5:30", title: "Fresh up", text: "Get ready, open a window, have your water and mat close by." },
  { from: "5:30", to: "6:00", title: "Yoga", text: "Live on Google Meet, every day.", slug: "yoga" },
  { from: "6:00", to: "6:15", title: "Meditation", text: "Live on Google Meet, every day.", slug: "meditation" },
  {
    from: "6:15",
    to: "6:30",
    title: "Pick one session",
    text: "Book the one you want that morning.",
    picks: [
      { slug: "gratitude", name: "Gratitude" },
      { slug: "hooponopono", name: "Ho'oponopono" },
      { slug: "visualization", name: "Visualization" },
      { slug: "water-therapy", name: "Water therapy" },
    ],
  },
  { from: "6:30", to: "7:00", title: "Stock market trading awareness", text: "Understanding markets and the risks that come with trading." },
];
