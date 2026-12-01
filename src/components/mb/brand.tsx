/** Brand mark: the lime creature's face in a tile. */
export function Emblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="var(--chartreuse)" />
      <circle cx="18" cy="22" r="8" fill="#FFFDF4" />
      <circle cx="31" cy="22" r="8" fill="#FFFDF4" />
      <circle cx="17" cy="23.5" r="4.2" fill="var(--ink)" />
      <circle cx="30" cy="23.5" r="4.2" fill="var(--ink)" />
      <path d="M12 12.5 Q17 10 22 11.5 M27 11.5 Q32 10 37 12.5" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="23" cy="34" r="1.3" fill="var(--ink)" />
      <circle cx="26.5" cy="34" r="1.3" fill="var(--ink)" />
    </svg>
  );
}
