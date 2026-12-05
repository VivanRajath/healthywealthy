export function Logo() {
  return (
    <a href="/" className="brand" aria-label="1% Daily Healthy Wealthy Club, home">
      <img className="brand__mark" src="/brand/logo-mark.png" width={40} height={40} alt="" aria-hidden />
      <span className="brand__name">
        1% Daily
        <br />
        <b>Healthy Wealthy Club</b>
      </span>
    </a>
  );
}
