"use client";

import { useTimetable } from "@/lib/useTimetable";
import { classOf, slotsText } from "@/lib/sessions";

/* A class's days and times, straight from the admin's sheet (never made-up times). */
export function ClassWhen({ slug }: { slug: string }) {
  const { t, loaded } = useTimetable();
  if (!loaded) return <>&nbsp;</>;
  const row = classOf(t, slug);
  if (!row) return <>Coming soon</>;
  if (row.status !== "Active") return <>Paused for now</>;
  return <>{slotsText(t, slug) || "Times to be announced"}</>;
}

/* How many classes are Active in the sheet right now. */
export function ActiveClassCount() {
  const { t, loaded } = useTimetable();
  if (!loaded) return <>&nbsp;</>;
  return <>{t.classes.filter((c) => c.status === "Active").length}</>;
}
