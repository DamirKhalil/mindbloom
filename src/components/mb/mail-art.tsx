import type { MailKind } from "@/lib/mail-kind";

/** Hero: sprout with envelope on a lime hill. */
export function MailHeroArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 140" aria-hidden="true">
      <path d="M0 118 Q55 88 110 100 Q165 112 220 86 V140 H0 Z" fill="var(--chartreuse)" />
      <path d="M0 128 Q70 108 120 118 Q170 128 220 108 V140 H0 Z" fill="color-mix(in oklab, var(--chartreuse) 70%, white)" />
      <g transform="translate(118 18)">
        <path d="M18 12 C10 4 14 -6 24 -4 C22 4 20 10 18 12Z" fill="oklch(0.93 0.035 90)" />
        <path d="M24 12 C30 2 42 -2 48 8 C40 14 30 14 24 12Z" fill="oklch(0.93 0.035 90)" />
        <path d="M-4 92 V48 C-4 28 16 22 42 22 C72 22 94 34 94 58 V92 Q94 104 82 104 H8 Q-4 104 -4 92Z" fill="var(--chartreuse)" />
        <ellipse cx="28" cy="56" rx="13" ry="12.5" fill="var(--cream)" />
        <ellipse cx="62" cy="52" rx="12.5" ry="13" fill="#FFFDF6" />
        <ellipse cx="32" cy="54" rx="5.5" ry="6.5" fill="var(--ink)" />
        <ellipse cx="66" cy="50" rx="5.5" ry="6.5" fill="var(--ink)" />
        <circle cx="33.5" cy="51.5" r="1.6" fill="#fff" />
        <circle cx="67.5" cy="47.5" r="1.6" fill="#fff" />
        <path d="M40 72 Q50 78 60 70" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <g transform="translate(8 70)">
          <rect x="0" y="8" width="70" height="46" rx="8" fill="#FFFDF6" stroke="var(--ink)" strokeWidth="3" />
          <path d="M0 16 L35 40 L70 16" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="35" cy="34" r="8" fill="var(--rose)" />
          <path d="M35 30 C33 28 30 29 30 32 C30 35 35 38 35 38 C35 38 40 35 40 32 C40 29 37 28 35 30Z" fill="#FFFDF6" />
        </g>
        <path d="M78 8 L84 0 M88 14 L96 8 M74 20 L82 22" stroke="var(--sun)" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Small themed sprout for a mail card. */
export function MailCardArt({ kind, className }: { kind: MailKind; className?: string }) {
  const body = "M4 78 V42 C4 26 20 20 40 20 C62 20 80 30 80 50 V78 Q80 90 68 90 H16 Q4 90 4 78Z";
  return (
    <svg className={className} viewBox="0 0 96 96" aria-hidden="true">
      <path d="M20 16 C14 8 18 -2 28 0 C26 8 22 14 20 16Z" fill="oklch(0.93 0.035 90)" />
      <path d="M28 16 C34 6 48 2 54 12 C46 18 36 18 28 16Z" fill="oklch(0.93 0.035 90)" />
      <path d={body} fill="var(--chartreuse)" />
      <ellipse cx="30" cy="48" rx="11" ry="10.5" fill="var(--cream)" />
      <ellipse cx="56" cy="44" rx="10.5" ry="11" fill="#FFFDF6" />
      <ellipse cx="33" cy="46" rx="4.5" ry="5.2" fill="var(--ink)" />
      <ellipse cx="59" cy="42" rx="4.5" ry="5.2" fill="var(--ink)" />
      {kind === "reply" && (
        <g>
          <path d="M58 58 H86 V78 H58 Z" fill="var(--lilac)" />
          <path d="M62 64 H78 M62 70 H74" stroke="#FFFDF6" strokeWidth="3" strokeLinecap="round" />
          <path d="M22 8 H42 L50 18 H14 Z" fill="var(--ink)" />
        </g>
      )}
      {kind === "action" && (
        <g>
          <rect x="52" y="56" width="36" height="28" rx="4" fill="var(--apricot)" />
          <path d="M56 56 V50 H84 V56" stroke="var(--ink)" strokeWidth="3" fill="none" />
        </g>
      )}
      {kind === "calendar" && (
        <g>
          <rect x="54" y="54" width="30" height="28" rx="5" fill="#FFFDF6" stroke="var(--ink)" strokeWidth="2.5" />
          <path d="M62 48 V56 M76 48 V56" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="69" cy="68" r="4" fill="var(--skyblue)" />
          <path d="M18 62 Q28 50 40 60" stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {kind === "news" && (
        <g>
          <path d="M58 40 L88 28 V78 L58 66 Z" fill="var(--skyblue)" />
          <circle cx="70" cy="52" r="6" fill="#FFFDF6" />
        </g>
      )}
      {kind === "other" && (
        <g>
          <rect x="50" y="58" width="34" height="24" rx="5" fill="#FFFDF6" stroke="var(--ink)" strokeWidth="2.5" />
          <path d="M50 64 L67 74 L84 64" stroke="var(--ink)" strokeWidth="2.5" fill="none" />
        </g>
      )}
    </svg>
  );
}
