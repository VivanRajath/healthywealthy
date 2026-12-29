/*
  The fixed, non-bookable parts of the club's morning (India time). The bookable sessions come from
  the Google Sheet's Classes and Schedule tabs: Yoga and Meditation at 5:30 on Meet link 1, and the
  day's session at 6:10 on Meet link 2 (one of Gratitude, Ho'oponopono, Visualization or Water
  therapy, whichever the admin schedules for that day). Google Meet's free plan ends calls at
  60 minutes, so the morning is split into two calls with a break between.
  ifNoSession: shown only when the sheet has no session starting at that minute on that day.
*/
export type RoutineStep = { from: number; to?: number; title: string; text: string; ifNoSession?: boolean };

const m = (h: number, min = 0) => h * 60 + min;

export const routine: RoutineStep[] = [
  { from: m(5), title: "Wake up", text: "Same time every day. The morning email with today's quote and links arrives now." },
  { from: m(5), to: m(5, 30), title: "Fresh up", text: "Water and mat ready before the first session." },
  { from: m(6), to: m(6, 10), title: "Break", text: "Ten minutes. The next session has its own Meet link." },
  { from: m(6, 10), to: m(6, 25), title: "Today's session", text: "Gratitude, Ho'oponopono, Visualization or Water therapy. The day's session shows here once it is set.", ifNoSession: true },
  { from: m(6, 25), to: m(6, 55), title: "Stock market trading awareness", text: "Straight after the day's session, on the same Meet link." },
];
