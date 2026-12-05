"use client";

import { useState } from "react";

/*
  Date of birth as three dropdowns (day, month, year): quicker than a calendar, which makes
  people page back through decades, and the same on every phone. Submits as a hidden
  "dob" field in YYYY-MM-DD once all three are chosen, or "" until then.
*/

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - 5 - 1930 + 1 }, (_, i) => THIS_YEAR - 5 - i);
const daysIn = (m: number, y: number) => new Date(y || 2000, m || 1, 0).getDate();

type Props = {
  id: string;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  onChange?: () => void;
};

export function DobPicker({ id, invalid, describedBy, className = "", onChange }: Props) {
  const [d, setD] = useState("");
  const [m, setM] = useState("");
  const [y, setY] = useState("");
  const max = daysIn(Number(m), Number(y));

  const pick = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    set(e.target.value);
    onChange?.();
  };
  // A day past the end of the chosen month (31 Feb) counts as not chosen.
  const day = Number(d) > max ? "" : d;
  const value = day && m && y ? `${y}-${m.padStart(2, "0")}-${day.padStart(2, "0")}` : "";

  const common = { "aria-invalid": invalid || undefined, "aria-describedby": describedBy };

  return (
    <div className={`dob ${className}`} role="group" aria-labelledby={`${id}-label`}>
      <select id={id} data-f="dob" aria-label="Day" value={day} onChange={pick(setD)} {...common}>
        <option value="">Day</option>
        {Array.from({ length: max }, (_, i) => (
          <option key={i + 1} value={String(i + 1)}>
            {i + 1}
          </option>
        ))}
      </select>
      <select aria-label="Month" value={m} onChange={pick(setM)} {...common}>
        <option value="">Month</option>
        {MONTHS.map((name, i) => (
          <option key={name} value={String(i + 1)}>
            {name}
          </option>
        ))}
      </select>
      <select aria-label="Year" value={y} onChange={pick(setY)} autoComplete="bday-year" {...common}>
        <option value="">Year</option>
        {YEARS.map((yr) => (
          <option key={yr} value={String(yr)}>
            {yr}
          </option>
        ))}
      </select>
      <input type="hidden" name="dob" value={value} />
    </div>
  );
}
