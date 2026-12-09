"use client";

import { NextUp } from "./NextUp";
import { ClassGrid } from "./ClassGrid";
import { Orb } from "./SButton";

export function Health() {
  return (
    <section className="section" id="health">
      <div className="wrap">
        <p className="eyebrow eyebrow--sun">Health</p>
        <h2 className="h2" id="schedule">
          Classes schedule.
          <br />
          <span className="muted">Live on Google Meet, book a time.</span>
        </h2>
        <NextUp />

        <h3 className="sub" id="classes">
          Pick your class. <span className="muted">Live on Google Meet, free for members.</span>
        </h3>
        <ClassGrid />
        <p className="classes-all">
          <a className="btn btn--orb" href="/classes/">
            See all classes and times <Orb />
          </a>
        </p>
      </div>
    </section>
  );
}
