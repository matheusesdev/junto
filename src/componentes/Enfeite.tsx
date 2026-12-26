/** Uma linha da cartela, com uma bolinha de cada valor. */
export function Enfeite() {
  return (
    <div className="enfeite" aria-hidden>
      {[5, 10, 20, 50, 100].map((v, i) => (
        <span key={v} className={`bola v${v}${i < 3 ? " cheia" : ""}`}>{v}</span>
      ))}
    </div>
  );
}
