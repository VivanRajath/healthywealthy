export function Logo() {
  return (
    <a href="/" className="brand" aria-label="1% Daily Healthy Wealthy, home">
      <img className="brand__hat xmas-only" src="/xmas/santa-hat.svg" width={28} height={28} alt="" aria-hidden />
      <img className="brand__mark" src="/brand/logo-mark.png" width={40} height={40} alt="" aria-hidden />
      <span className="brand__name">
        1% Daily
        <br />
        <b>Healthy Wealthy</b>
      </span>
    </a>
  );
}
