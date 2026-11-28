/** Logotipo tipográfico: «arte» en Instrument Serif y «.cr» en siena cursiva (como «historia.cr» usa el rojo). */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      arte<span className="tld">.cr</span>
    </span>
  );
}
