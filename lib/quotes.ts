/*
  Starter quotes for the 5:00 am morning email, written for the club (no outside sources).
  The admin's "Quotes" tab in the Google Sheet replaces this list as soon as it has any rows;
  these are only used when that tab is empty. One quote per day, in order, repeating.
*/
export const STARTER_QUOTES: { text: string; by?: string }[] = [
  { text: "One percent better than yesterday is enough. Do it again tomorrow." },
  { text: "You do not need a perfect morning. You only need to show up for this one." },
  { text: "Small steps, taken every day, go further than big plans that wait." },
  { text: "The body you move today is the body that carries you tomorrow." },
  { text: "Calm is a skill. Every morning you practise it, it gets easier." },
  { text: "Start with gratitude and the day has already gone a little right." },
  { text: "Consistency beats intensity. Come back, even on the slow days." },
  { text: "A quiet mind makes better choices, with health and with money." },
  { text: "Drink your water, breathe slowly, and begin." },
  { text: "Your future self is built from ordinary mornings like this one." },
  { text: "Let go of what yesterday took. Today has its own work." },
  { text: "Wealth and health grow the same way: a little, often, for a long time." },
  { text: "Notice one good thing before you check your phone." },
  { text: "Progress you can repeat is worth more than progress you cannot." },
  { text: "Stretch a little further than yesterday, and no further than today allows." },
  { text: "The hardest part of the morning is the first step onto the mat. You have taken it." },
  { text: "See it clearly, then take one step towards it today." },
  { text: "Forgive quickly, breathe deeply, start again." },
  { text: "You are not behind. You are exactly one morning further than you were." },
  { text: "Discipline is remembering what you want most, at 5 am." },
  { text: "A steady breath is the shortest path back to yourself." },
  { text: "Every streak starts with day one. Every comeback starts with today." },
  { text: "Look after your energy. Everything else you do depends on it." },
  { text: "Patience is not waiting. It is doing the small thing again and again." },
  { text: "Show up for yourself the way you would show up for a friend." },
  { text: "The habit is the reward. The results follow quietly." },
  { text: "Be gentle with your body and firm with your routine." },
  { text: "Thirty minutes for yourself is not selfish. It is maintenance." },
  { text: "Today, choose progress over perfect." },
  { text: "Rest is part of the work. Then begin again." },
  { text: "End the month stronger than you started it. One morning at a time." },
];

/** The quote for a calendar date (YYYY-MM-DD): same for everyone that day, next one tomorrow. */
export function quoteFor<T>(list: T[], date: string): T | undefined {
  if (!list.length) return undefined;
  const [y, m, d] = date.split("-").map(Number);
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return list[((day % list.length) + list.length) % list.length];
}
