"use client";

import { content } from "@/lib/content";
import { NextUp } from "./NextUp";
import { ClassGrid } from "./ClassGrid";
import { Orb } from "./SButton";

export function Health() {
  const c = content.health;
  return (
    <section className="section" id="health">
      <div className="wrap">
        <p className="eyebrow eyebrow--sun">Health</p>
        <h2 className="h2">
          {c.pillarsHeading}
          <br />
          <span className="muted">{c.pillarsSub}</span>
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
