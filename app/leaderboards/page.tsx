import type { Metadata } from "next";
import { CalendarCheck, Flame, Moon, Percent } from "lucide-react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Sections";
import { Orb } from "@/components/SButton";
import { Leaderboard } from "@/components/Leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard | 1% Daily Healthy Wealthy",
  description: "The 30 day challenge leaderboard: who showed up most this month, and of all time. Updated every night at 9 pm.",
};

const rules = [
  { Icon: CalendarCheck, title: "A day counts once", text: "Join at least one live class on a day and that day counts. Two classes on the same day still count as one." },
  { Icon: Flame, title: "Streaks", text: "Your streak is the days in a row you have shown up. Miss a full day and it starts again." },
  { Icon: Percent, title: "Consistency", text: "Days you joined this month, out of the days so far. Showing up beats showing off." },
  { Icon: Moon, title: "Updated at 9 pm", text: "The board is worked out once a night at 9 pm India time, so it stays still during the day." },
];

/* Health side: keeps the sunrise colours whichever side was chosen, like the class pages. */
export default function LeaderboardsRoute() {
  return (
    <>
      <Nav ticker={false} />
      <main id="main" className="pg" data-mode="health">
        <div className="wrap">
          <header className="pg__head">
            <div>
              <p className="eyebrow eyebrow--sun">The 30 day challenge</p>
              <h1 className="pg__title">
                <span>Who showed up</span> this month.
              </h1>
            </div>
            <p className="pg__lede">Join a live class through your link and you are on the board. Ranked by days, then by streak.</p>
          </header>

          <div className="lb">
            <div className="board lb__board">
              <Leaderboard />
            </div>

            <div className="lb__rules">
              <p className="label">How the board works</p>
              <ul>
                {rules.map(({ Icon, title, text }) => (
                  <li key={title}>
                    <span className="pg__icon" aria-hidden>
                      <Icon size={18} strokeWidth={1.7} />
                    </span>
                    <div>
                      <h2>{title}</h2>
                      <p>{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <a className="btn btn--orb" href="/classes/">
                Book a class <Orb />
              </a>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
