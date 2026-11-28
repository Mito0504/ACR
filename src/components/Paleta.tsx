/** Filete de cinco pigmentos, firma visual de arte.cr. */
export function Paleta({ className = "", reveal = false }: { className?: string; reveal?: boolean }) {
  return (
    <div className={`paleta ${className}`} aria-hidden data-reveal={reveal ? "draw" : undefined}>
      <span /><span /><span /><span /><span />
    </div>
  );
}
