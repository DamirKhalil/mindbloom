// Hero creature from the approved mockup: a wavy lime body that is the card itself,
// plus the face (tuft, brows, huge eyes) cropped at the hump on the right.
// Pupils follow the CTA (.mb-cta); blink is rare; both off under reduced motion.

/** Card silhouette, stretched to the card box (viewBox 895x345). */
export function SproutBody({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 895 345" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        d="M0 290 C0 326 22 345 58 345 L836 345 C872 345 894 326 894 290 L894 150 C894 58 850 0 762 0 C704 0 690 18 664 40 C628 70 578 86 498 86 C378 86 238 42 108 38 C38 36 0 72 0 132 Z"
        fill="var(--chartreuse)"
      />
    </svg>
  );
}

/** Face + tuft. viewBox spans x 500–895 and y -100–300 of the body coordinates. */
export function SproutFace({ className }: { className?: string }) {
  return (
    <svg viewBox="500 -100 395 400" className={className} aria-hidden="true">
      <path d="M700 14 C660 6 616 -30 624 -72 C660 -64 700 -30 700 14Z" fill="oklch(0.93 0.035 90)" />
      <path d="M708 16 C700 -30 736 -88 790 -96 C800 -44 760 0 708 16Z" fill="oklch(0.93 0.035 90)" />
      <path d="M548 96 Q600 58 670 108" stroke="var(--ink)" strokeWidth="22" strokeLinecap="round" fill="none" />
      <path d="M724 86 Q762 18 846 42" stroke="var(--ink)" strokeWidth="22" strokeLinecap="round" fill="none" />
      <g className="mb-blink">
        <ellipse cx="606" cy="192" rx="88" ry="84" fill="#FBF6E8" />
        <ellipse cx="790" cy="132" rx="82" ry="86" fill="#FFFDF6" />
        <g className="mb-pupils">
          <ellipse cx="650" cy="152" rx="40" ry="46" fill="var(--ink)" />
          <ellipse cx="826" cy="118" rx="40" ry="46" fill="var(--ink)" />
          <circle cx="656" cy="136" r="10" fill="#fff" />
          <circle cx="830" cy="100" r="10" fill="#fff" />
        </g>
      </g>
      <circle cx="708" cy="246" r="5.5" fill="var(--ink)" />
      <circle cx="728" cy="241" r="5.5" fill="var(--ink)" />
    </svg>
  );
}
