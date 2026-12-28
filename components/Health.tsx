"use client";

import { ClassGrid } from "./ClassGrid";
import { Morning } from "./Morning";
import { Orb } from "./SButton";

export function Health() {
  return (
    <section className="section" id="health">
      <div className="wrap">
        <p className="eyebrow eyebrow--sun">Health</p>
        <h2 className="h2" id="schedule">
          The morning, 5:00 to 7:00 am.
          <br />
          <span className="muted">Pick a day, book your sessions.</span>
        </h2>
        <Morning />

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
