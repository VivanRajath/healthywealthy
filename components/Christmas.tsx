/*
  Christmas season: falling snow, hanging ornaments in the hero and holly in the footer.
  Everything here shows only while <html> has the "xmas" class, which the boot script in
  app/layout.tsx sets until 6 January, so the site goes back to normal by itself.

  Free SVGs, unchanged apart from the snowflake colour:
    santa-hat, bauble, holly, jingle-bells: "with icons Christmas" set, MIT licence (via Iconify)
    snowflake: Material Design Icons, Apache 2.0 licence (via Iconify)
*/

// Fixed positions (not Math.random) so the server and browser render the same markup.
const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 8 + ((i * 7) % 4) * 4,
  dur: 9 + ((i * 5) % 7) * 1.6,
  delay: -((i * 13) % 17),
  drift: ((i % 5) - 2) * 18,
  far: i % 3 === 0,
}));

export function Snow() {
  return (
    <div className="xmas-snow xmas-only" aria-hidden>
      {FLAKES.map((f, i) => (
        <img
          key={i}
          src="/xmas/snowflake.svg"
          alt=""
          width={f.size}
          height={f.size}
          className={f.far ? "is-far" : undefined}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

const ORNAMENTS = [
  { side: "left", x: 2.5, len: 70, src: "bauble", size: 44 },
  { side: "left", x: 8, len: 140, src: "jingle-bells", size: 46 },
  { side: "left", x: 13, len: 98, src: "bauble", size: 32 },
  { side: "right", x: 13, len: 104, src: "bauble", size: 34 },
  { side: "right", x: 8, len: 150, src: "bauble", size: 44 },
  { side: "right", x: 2.5, len: 78, src: "jingle-bells", size: 42 },
];

export function HeroOrnaments() {
  return (
    <div className="xmas-hang xmas-only" aria-hidden>
      {ORNAMENTS.map((o, i) => (
        <span
          key={i}
          className="xmas-hang__item"
          style={{ [o.side]: `${o.x}%`, animationDelay: `${-i * 0.7}s` } as React.CSSProperties}
        >
          <i style={{ height: o.len }} />
          <img src={`/xmas/${o.src}.svg`} alt="" width={o.size} height={o.size} />
        </span>
      ))}
    </div>
  );
}

export function FootHolly() {
  return (
    <div className="xmas-holly xmas-only" aria-hidden>
      <img src="/xmas/holly.svg" alt="" width={56} height={56} />
      <img src="/xmas/holly.svg" alt="" width={56} height={56} />
    </div>
  );
}
