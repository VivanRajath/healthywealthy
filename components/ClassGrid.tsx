"use client";

import { ArrowUpRight, Clock } from "lucide-react";
import { srcset } from "@/lib/content";
import { classes } from "@/lib/classes";
import { useTimetable } from "@/lib/useTimetable";

/* Class tiles. Paused classes (Status in the sheet) are hidden; the sheet's summary replaces the tagline when set. */
export function ClassGrid() {
  const { t, loaded } = useTimetable();
  const rows = new Map(t.classes.map((x) => [x.slug, x]));
  // Only classes that are in the sheet and Active, once the sheet has loaded.
  return (
    <div className="classes-grid" aria-busy={!loaded}>
      {classes
        .filter((k) => loaded && rows.get(k.slug)?.status === "Active")
        .map((k) => {
          const row = rows.get(k.slug);
          return (
            <a key={k.slug} className="klass" href={`/classes/${k.slug}/`}>
              <span className="klass__img">
                {row?.image ? (
                  <img src={row.image} alt={k.heroAlt} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                ) : (
                  <img src={k.hero.replace("w=2400", "w=900")} srcSet={srcset(k.hero)} sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw" alt={k.heroAlt} loading="lazy" decoding="async" />
                )}
              </span>
              <span className="klass__body">
                <span className="klass__name">
                  {k.name}
                  <ArrowUpRight size={18} strokeWidth={1.8} aria-hidden />
                </span>
                <span className="klass__line">{row?.summary || k.tagline}</span>
                <span className="meta">
                  <span>
                    <Clock size={13} aria-hidden /> {row?.duration || 60} min
                  </span>
                  {row?.teacher && <span>with {row.teacher}</span>}
                  <i className="int" role="img" style={{ "--i": k.facts.intensity } as React.CSSProperties} aria-label={`Intensity ${k.facts.intensity} of 5`} />
                </span>
              </span>
            </a>
          );
        })}
    </div>
  );
}
