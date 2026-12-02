/** Flat black cat with bold eyes — poster motif for Holidays. */
export function HolidayCat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true">
      <path
        d="M18 78 C10 52 18 18 40 10 L52 32 L68 32 L80 10 C102 18 110 52 102 78 Z"
        fill="#111"
      />
      <path d="M40 10 L28 -2 L52 32 Z" fill="#111" />
      <path d="M80 10 L92 -2 L68 32 Z" fill="#111" />
      <circle cx="48" cy="48" r="14" fill="#fff" />
      <circle cx="78" cy="48" r="14" fill="#fff" />
      <circle cx="50" cy="50" r="5.5" fill="#111" />
      <circle cx="80" cy="50" r="5.5" fill="#111" />
      <circle cx="52" cy="48" r="1.6" fill="#fff" />
      <circle cx="82" cy="48" r="1.6" fill="#fff" />
      <path d="M58 62 Q63 68 68 62" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M20 58 H6 M22 66 H4 M98 58 H114 M96 66 H116" stroke="#111" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HolidayCatPeek({ className }: { className?: string }) {
  return <img src="/holidays/cat-peek.png" alt="" className={className} draggable={false} aria-hidden="true" />;
}
