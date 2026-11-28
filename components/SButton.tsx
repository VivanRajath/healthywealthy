type Variant = "light" | "dark" | "glass";

/* The glowing sphere at the end of a button, in the side's own colour. */
export function Orb() {
  return <span className="orb" aria-hidden />;
}

/*
  Pill button with the orb. "light" and "dark" both draw the orb button (kept as names so
  older call sites keep working); "glass" draws the quiet outline button with no orb.
*/
export function SButton({
  href,
  children,
  variant = "light",
  arrow = true,
  className = "",
  onClick,
}: {
  href: string;
  children: React.ReactNode;
  variant?: Variant;
  arrow?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  const ghost = variant === "glass" || !arrow;
  return (
    <a href={href} className={`btn ${ghost ? "btn--ghost" : "btn--orb"} ${className}`} onClick={onClick}>
      {children}
      {!ghost && <Orb />}
    </a>
  );
}
