/*
  The fixed, non-bookable parts of the club's morning (India time). The bookable sessions in between
  (yoga, meditation and the 6:15 choices) are not listed here: they come from the Google Sheet's
  Classes and Schedule tabs, so whatever the admin sets there is what the timetable shows.
*/
export type RoutineStep = { from: number; to?: number; title: string; text: string };

const m = (h: number, min = 0) => h * 60 + min;

export const routine: RoutineStep[] = [
  { from: m(5), title: "Wake up", text: "Same time every day." },
  { from: m(5), to: m(5, 30), title: "Fresh up", text: "Water and mat ready before the first session." },
  { from: m(6, 30), to: m(7), title: "Stock market trading awareness", text: "Understanding markets and the risks of trading." },
];
