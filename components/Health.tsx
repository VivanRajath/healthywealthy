"use client";

import { NextUp } from "./NextUp";
import { ClassGrid } from "./ClassGrid";
import { Orb } from "./SButton";
import { routine } from "@/lib/routine";

export function Health() {
  return (
    <section className="section" id="health">
      <div className="wrap">
        <p className="eyebrow eyebrow--sun">Health</p>
        <h2 className="h2" id="schedule">
          The morning, 5:00 to 7:00 am.
          <br />
          <span className="muted">Yoga and meditation every day, then pick your session.</span>
        </h2>
        <ol className="routine" aria-label="Daily morning timetable, India time">
          {routine.map((r) => (
            <li key={r.title} className={r.slug || r.picks ? "routine__row is-live" : "routine__row"}>
              <p className="routine__time">
                {r.from}
                {r.to && <span> to {r.to}</span>}
                <small>am</small>
              </p>
              <div className="routine__what">
                <h3>{r.slug ? <a href={`/classes/${r.slug}/`}>{r.title}</a> : r.title}</h3>
                <p>{r.text}</p>
                {r.picks && (
                  <ul className="routine__picks">
                    {r.picks.map((p) => (
                      <li key={p.slug}>
                        <a href={`/classes/${p.slug}/`}>{p.name}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>

        <h3 className="sub sub--tight">
          Next sessions. <span className="muted">Book a time and we email your Meet link.</span>
        </h3>
        <NextUp />

        <h3 className="sub" id="classes">
          Every session. <span className="muted">Live on Google Meet, free for members.</span>
        </h3>
        <ClassGrid />
        <p className="classes-all">
          <a className="btn btn--orb" href="/classes/">
            See all sessions and times <Orb />
          </a>
        </p>
      </div>
    </section>
  );
}
