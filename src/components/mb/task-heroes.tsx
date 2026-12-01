import type { EventKind } from "@/lib/event-kind";

/** Category heroes for the today-tasks board — poses match Elena’s reference. */
export function TaskHero({ kind, className }: { kind: EventKind; className?: string }) {
  if (kind === "sport") {
    return (
      <svg className={className} viewBox="0 0 160 140" aria-hidden="true">
        <path d="M0 108 Q40 92 80 100 Q120 108 160 90 V140 H0 Z" fill="color-mix(in oklab, var(--skyblue) 45%, white)" />
        <path d="M0 118 Q50 108 90 114 Q130 120 160 104 V140 H0 Z" fill="color-mix(in oklab, var(--skyblue) 30%, white)" />
        <ellipse cx="78" cy="70" rx="46" ry="40" fill="var(--chartreuse)" />
        <path d="M48 58 H108" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
        <ellipse cx="58" cy="62" rx="12" ry="11" fill="#FFFDF6" />
        <ellipse cx="92" cy="58" rx="12" ry="11" fill="#FFFDF6" />
        <ellipse cx="60" cy="62" rx="5" ry="5.5" fill="var(--ink)" />
        <ellipse cx="94" cy="58" rx="5" ry="5.5" fill="var(--ink)" />
        <path d="M68 82 Q78 88 90 80" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M30 78 Q18 70 22 58" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M124 72 Q138 64 134 52" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  if (kind === "family") {
    return (
      <svg className={className} viewBox="0 0 170 140" aria-hidden="true">
        <g transform="translate(8 28)">
          <ellipse cx="28" cy="58" rx="22" ry="28" fill="var(--chartreuse)" />
          <ellipse cx="22" cy="48" rx="7" ry="7" fill="#FFFDF6" />
          <ellipse cx="34" cy="46" rx="7" ry="7" fill="#FFFDF6" />
          <circle cx="23" cy="48" r="2.8" fill="var(--ink)" />
          <circle cx="35" cy="46" r="2.8" fill="var(--ink)" />
        </g>
        <g transform="translate(48 18)">
          <ellipse cx="34" cy="62" rx="28" ry="36" fill="var(--chartreuse)" />
          <ellipse cx="26" cy="50" rx="8" ry="8" fill="#FFFDF6" />
          <ellipse cx="42" cy="48" rx="8" ry="8" fill="#FFFDF6" />
          <circle cx="27.5" cy="50" r="3.2" fill="var(--ink)" />
          <circle cx="43.5" cy="48" r="3.2" fill="var(--ink)" />
          <path d="M28 68 Q34 72 42 66" stroke="var(--ink)" strokeWidth="2" fill="none" />
        </g>
        <g transform="translate(98 34)">
          <ellipse cx="24" cy="50" rx="20" ry="26" fill="color-mix(in oklab, var(--chartreuse) 80%, white)" />
          <ellipse cx="18" cy="42" rx="6.5" ry="6.5" fill="#FFFDF6" />
          <ellipse cx="30" cy="40" rx="6.5" ry="6.5" fill="#FFFDF6" />
          <circle cx="19" cy="42" r="2.5" fill="var(--ink)" />
          <circle cx="31" cy="40" r="2.5" fill="var(--ink)" />
        </g>
        <g transform="translate(72 58)">
          <ellipse cx="18" cy="36" rx="16" ry="22" fill="color-mix(in oklab, var(--chartreuse) 70%, white)" />
          <ellipse cx="13" cy="30" rx="5" ry="5" fill="#FFFDF6" />
          <ellipse cx="23" cy="28" rx="5" ry="5" fill="#FFFDF6" />
          <circle cx="13.5" cy="30" r="2" fill="var(--ink)" />
          <circle cx="23.5" cy="28" r="2" fill="var(--ink)" />
        </g>
        <path
          d="M118 22 C114 18 108 20 108 26 C108 32 118 38 118 38 C118 38 128 32 128 26 C128 20 122 18 118 22Z"
          fill="var(--rose)"
        />
      </svg>
    );
  }

  // study / default: glasses + open book
  return (
    <svg className={className} viewBox="0 0 160 140" aria-hidden="true">
      <ellipse cx="78" cy="78" rx="48" ry="42" fill="var(--chartreuse)" />
      <path d="M54 18 C46 8 52 -2 62 2 C60 10 56 16 54 18Z" fill="oklch(0.93 0.035 90)" />
      <path d="M62 18 C70 6 88 2 94 14 C84 20 70 22 62 18Z" fill="oklch(0.93 0.035 90)" />
      <ellipse cx="58" cy="68" rx="13" ry="12" fill="#FFFDF6" />
      <ellipse cx="92" cy="64" rx="13" ry="12" fill="#FFFDF6" />
      <ellipse cx="60" cy="68" rx="5.5" ry="6" fill="var(--ink)" />
      <ellipse cx="94" cy="64" rx="5.5" ry="6" fill="var(--ink)" />
      <path d="M70 62 H80" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="58" cy="68" r="15" fill="none" stroke="var(--ink)" strokeWidth="3" />
      <circle cx="92" cy="64" r="15" fill="none" stroke="var(--ink)" strokeWidth="3" />
      <path d="M64 86 Q78 94 94 84" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <g transform="translate(86 88) rotate(-18)">
        <path d="M0 8 L28 0 L34 34 L6 42 Z" fill="var(--lilac)" />
        <path d="M4 12 L30 4" stroke="#FFFDF6" strokeWidth="2" />
        <path d="M6 18 L30 10" stroke="#FFFDF6" strokeWidth="2" />
        <path d="M8 24 L28 16" stroke="#FFFDF6" strokeWidth="2" />
      </g>
      <path d="M28 70 Q16 60 20 48" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
