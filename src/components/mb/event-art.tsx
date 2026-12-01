// Small scene for an event card: a lime hero peeks in and reacts to a themed prop.
// Heroes share the same language (lime, cream eyes, navy pupils) but differ by kind pose.
import type { EventKind } from "@/lib/event-kind";
import { useEffect, useRef, useState } from "react";

function Prop({ kind }: { kind: EventKind }) {
  const ink = "var(--ink)";
  switch (kind) {
    case "study":
      return (
        <g className="event-laptop">
          <rect x="96" y="40" width="54" height="38" rx="6" fill={ink} />
          <rect x="102" y="47" width="22" height="5" rx="2.5" fill="var(--chartreuse)" />
          <rect x="102" y="57" width="34" height="5" rx="2.5" fill="var(--skyblue)" />
          <rect x="108" y="67" width="18" height="5" rx="2.5" fill="var(--apricot)" />
          <path d="M88 82 H158 L152 90 H94 Z" fill={ink} />
        </g>
      );
    case "meeting":
      return (
        <g>
          <path d="M100 60 H124 V82 Q124 90 116 90 H108 Q100 90 100 82 Z" fill="var(--apricot)" />
          <path d="M124 66 Q133 66 133 73 Q133 80 124 80" stroke="var(--apricot)" strokeWidth="5" fill="none" />
          <path d="M132 64 H152 V84 Q152 90 146 90 H138 Q132 90 132 84 Z" fill={ink} />
          <path d="M108 52 Q104 46 109 40 M117 52 Q113 46 118 40" stroke={ink} strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      );
    case "trip":
      return (
        <g>
          <path d="M114 44 V36 Q114 32 118 32 H130 Q134 32 134 36 V44" stroke={ink} strokeWidth="5" fill="none" />
          <rect x="102" y="44" width="44" height="46" rx="8" fill="var(--apricot)" />
          <rect x="102" y="60" width="44" height="7" fill={ink} />
          <circle cx="112" cy="93" r="3.5" fill={ink} />
          <circle cx="136" cy="93" r="3.5" fill={ink} />
        </g>
      );
    case "health":
      return (
        <g>
          <rect x="100" y="46" width="50" height="42" rx="9" fill="#FFFDF4" />
          <path d="M125 54 V80 M112 67 H138" stroke="var(--apricot)" strokeWidth="9" strokeLinecap="round" />
          <path d="M116 46 V40 Q116 37 119 37 H131 Q134 37 134 40 V46" stroke={ink} strokeWidth="4" fill="none" />
        </g>
      );
    case "sport":
      return (
        <g>
          <circle cx="126" cy="66" r="24" fill="#FFFDF4" />
          <path d="M126 54 L137 62 L133 75 H119 L115 62 Z" fill={ink} />
          <path
            d="M126 42 V54 M150 62 L137 62 M141 86 L133 75 M111 86 L119 75 M102 62 L115 62"
            stroke={ink}
            strokeWidth="3"
          />
        </g>
      );
    case "family":
      return (
        <g>
          <path d="M98 64 L125 40 L152 64 Z" fill="var(--apricot)" />
          <rect x="104" y="62" width="42" height="28" fill="#FFFDF4" />
          <rect x="119" y="72" width="12" height="18" rx="2" fill={ink} />
        </g>
      );
    default:
      return (
        <g>
          <rect x="102" y="38" width="44" height="54" rx="7" fill="#FFFDF4" />
          <rect x="115" y="33" width="18" height="9" rx="3" fill={ink} />
          <path
            d="M110 56 L114 60 L121 52 M110 74 L114 78 L121 70"
            stroke="var(--chartreuse)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path d="M126 57 H139 M126 75 H139" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </g>
      );
  }
}

/** Kind-specific hero: same sprout language, different pose / accessory. */
function Creature({ kind = "other", contained = false }: { kind?: EventKind; contained?: boolean }) {
  const body = contained
    ? "M-6 88 V54 C-6 34 14 28 40 28 C70 28 92 40 92 66 V88 Q92 100 80 100 H6 Q-6 100 -6 88Z"
    : "M-6 100 V54 C-6 34 14 28 40 28 C70 28 92 40 92 66 V100 Z";

  if (kind === "sport") {
    return (
      <g transform="translate(0 2) rotate(-6 40 70)">
        <path d="M44 30 C36 24 32 14 36 8 C44 12 48 22 44 30Z" fill="oklch(0.93 0.035 90)" />
        <path d="M47 30 C48 20 56 10 66 10 C66 20 58 28 47 30Z" fill="oklch(0.93 0.035 90)" />
        <path d="M18 34 H70" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
        <path d={body} fill="var(--chartreuse)" />
        <path d="M10 48 Q22 36 38 46" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M48 38 Q62 28 78 40" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <g className={contained ? "event-eyes" : undefined}>
          <ellipse cx="24" cy="60" rx="14" ry="13.5" fill="var(--cream)" />
          <ellipse cx="64" cy="52" rx="13.5" ry="14" fill="#FFFDF6" />
          <ellipse cx="28" cy="56" rx="6.5" ry="7.5" fill="var(--ink)" />
          <ellipse cx="70" cy="48" rx="6.5" ry="7.5" fill="var(--ink)" />
          <circle cx="29.5" cy="53" r="2" fill="#fff" />
          <circle cx="71.5" cy="45" r="2" fill="#fff" />
        </g>
        <path d="M36 78 Q44 84 54 76" stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === "meeting") {
    return (
      <g transform="translate(4 0)">
        <path d="M44 30 C36 24 32 14 36 8 C44 12 48 22 44 30Z" fill="oklch(0.93 0.035 90)" />
        <path d="M47 30 C48 20 56 10 66 10 C66 20 58 28 47 30Z" fill="oklch(0.93 0.035 90)" />
        <path d={body} fill="var(--chartreuse)" />
        <path d="M14 46 Q24 38 36 44" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M50 40 Q60 32 74 38" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <g className={contained ? "event-eyes" : undefined}>
          <ellipse cx="27" cy="62" rx="14" ry="13.5" fill="var(--cream)" />
          <ellipse cx="61" cy="56" rx="13.5" ry="14" fill="#FFFDF6" />
          <ellipse cx="33" cy="60" rx="6.5" ry="7.5" fill="var(--ink)" />
          <ellipse cx="67" cy="54" rx="6.5" ry="7.5" fill="var(--ink)" />
          <circle cx="34.5" cy="57" r="2" fill="#fff" />
          <circle cx="68.5" cy="51" r="2" fill="#fff" />
        </g>
        <path d="M78 52 Q92 40 88 28" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="88" cy="24" r="7" fill="var(--apricot)" />
        <circle cx="44" cy="80" r="1.8" fill="var(--ink)" />
        <circle cx="50" cy="79" r="1.8" fill="var(--ink)" />
      </g>
    );
  }

  if (kind === "trip") {
    return (
      <g transform="translate(-2 4)">
        <path d="M40 26 C34 18 40 8 50 10 C48 18 44 24 40 26Z" fill="oklch(0.93 0.035 90)" />
        <path d="M48 28 C54 16 68 12 74 22 C66 28 56 30 48 28Z" fill="oklch(0.93 0.035 90)" />
        <path d={body} fill="var(--chartreuse)" />
        <path d="M16 48 Q28 42 40 48" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M52 42 Q64 36 76 44" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" fill="none" />
        <g className={contained ? "event-eyes" : undefined}>
          <ellipse cx="30" cy="64" rx="13" ry="12.5" fill="var(--cream)" />
          <ellipse cx="62" cy="58" rx="12.5" ry="13" fill="#FFFDF6" />
          <ellipse cx="34" cy="64" rx="6" ry="7" fill="var(--ink)" />
          <ellipse cx="66" cy="58" rx="6" ry="7" fill="var(--ink)" />
          <circle cx="35.5" cy="61" r="1.8" fill="#fff" />
          <circle cx="67.5" cy="55" r="1.8" fill="#fff" />
        </g>
        <rect x="70" y="70" width="22" height="18" rx="4" fill="var(--skyblue)" />
        <path d="M76 70 V64" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === "health") {
    return (
      <g>
        <path d="M44 32 C38 26 36 16 42 10 C48 16 50 26 44 32Z" fill="#FFFDF4" />
        <path d="M48 32 C52 22 62 14 70 16 C68 26 58 32 48 32Z" fill="#FFFDF4" />
        <path d={body} fill="color-mix(in oklab, var(--chartreuse) 82%, white)" />
        <path d="M18 50 Q28 46 38 50" stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <path d="M52 44 Q62 40 74 46" stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <g className={contained ? "event-eyes" : undefined}>
          <ellipse cx="28" cy="64" rx="13" ry="12" fill="var(--cream)" />
          <ellipse cx="60" cy="60" rx="12.5" ry="12.5" fill="#FFFDF6" />
          <ellipse cx="30" cy="66" rx="5.5" ry="6" fill="var(--ink)" />
          <ellipse cx="62" cy="62" rx="5.5" ry="6" fill="var(--ink)" />
          <circle cx="31.5" cy="63.5" r="1.6" fill="#fff" />
          <circle cx="63.5" cy="59.5" r="1.6" fill="#fff" />
        </g>
        <path d="M38 82 Q46 78 54 82" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === "family") {
    return (
      <g>
        <path d="M44 30 C36 24 32 14 36 8 C44 12 48 22 44 30Z" fill="oklch(0.93 0.035 90)" />
        <path d="M47 30 C48 20 56 10 66 10 C66 20 58 28 47 30Z" fill="oklch(0.93 0.035 90)" />
        <path d={body} fill="var(--chartreuse)" />
        <path d="M14 46 Q24 38 36 44" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M50 40 Q60 32 74 38" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <g className={contained ? "event-eyes" : undefined}>
          <ellipse cx="27" cy="62" rx="14" ry="13.5" fill="var(--cream)" />
          <ellipse cx="61" cy="56" rx="13.5" ry="14" fill="#FFFDF6" />
          <ellipse cx="33" cy="60" rx="6.5" ry="7.5" fill="var(--ink)" />
          <ellipse cx="67" cy="54" rx="6.5" ry="7.5" fill="var(--ink)" />
          <circle cx="34.5" cy="57" r="2" fill="#fff" />
          <circle cx="68.5" cy="51" r="2" fill="#fff" />
        </g>
        <circle cx="18" cy="78" r="5" fill="var(--rose)" opacity="0.9" />
        <circle cx="72" cy="72" r="5" fill="var(--rose)" opacity="0.9" />
        <path d="M38 82 Q46 88 56 80" stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    );
  }

  if (kind === "study") {
    return (
      <g transform="translate(2 0) rotate(4 40 70)">
        <path d="M44 30 C36 24 32 14 36 8 C44 12 48 22 44 30Z" fill="oklch(0.93 0.035 90)" />
        <path d="M47 30 C48 20 56 10 66 10 C66 20 58 28 47 30Z" fill="oklch(0.93 0.035 90)" />
        <path d={body} fill="var(--chartreuse)" />
        <path d="M14 46 Q24 38 36 44" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M50 40 Q60 32 74 38" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <g className={contained ? "event-eyes" : undefined}>
          <ellipse cx="27" cy="62" rx="14" ry="13.5" fill="var(--cream)" />
          <ellipse cx="61" cy="56" rx="13.5" ry="14" fill="#FFFDF6" />
          <ellipse cx="36" cy="62" rx="6.5" ry="7.5" fill="var(--ink)" />
          <ellipse cx="70" cy="56" rx="6.5" ry="7.5" fill="var(--ink)" />
          <circle cx="37.5" cy="59" r="2" fill="#fff" />
          <circle cx="71.5" cy="53" r="2" fill="#fff" />
        </g>
        <circle cx="44" cy="80" r="1.8" fill="var(--ink)" />
        <circle cx="50" cy="79" r="1.8" fill="var(--ink)" />
        <rect x="6" y="70" width="16" height="20" rx="2" fill="var(--lilac)" transform="rotate(-12 14 80)" />
      </g>
    );
  }

  // other / default — clipboard buddy
  return (
    <>
      <path d="M44 30 C36 24 32 14 36 8 C44 12 48 22 44 30Z" fill="oklch(0.93 0.035 90)" />
      <path d="M47 30 C48 20 56 10 66 10 C66 20 58 28 47 30Z" fill="oklch(0.93 0.035 90)" />
      <path d={body} fill="var(--chartreuse)" />
      <path d="M14 46 Q24 38 36 44" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
      <path d="M50 40 Q60 32 74 38" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
      <g className={contained ? "event-eyes" : undefined}>
        <ellipse cx="27" cy="62" rx="14" ry="13.5" fill="var(--cream)" />
        <ellipse cx="61" cy="56" rx="13.5" ry="14" fill="#FFFDF6" />
        <ellipse cx="33" cy="60" rx="6.5" ry="7.5" fill="var(--ink)" />
        <ellipse cx="67" cy="54" rx="6.5" ry="7.5" fill="var(--ink)" />
        <circle cx="34.5" cy="57" r="2" fill="#fff" />
        <circle cx="68.5" cy="51" r="2" fill="#fff" />
      </g>
      <circle cx="44" cy="80" r="1.8" fill="var(--ink)" />
      <circle cx="50" cy="79" r="1.8" fill="var(--ink)" />
    </>
  );
}

export function EventArt({ kind, className }: { kind: EventKind; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !window.IntersectionObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => setMoving(visible && !motion.matches && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      update();
    });
    observer.observe(element);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return (
    <svg
      ref={ref}
      viewBox="-12 -4 184 116"
      className={className}
      data-motion={moving ? "running" : "paused"}
      aria-hidden="true"
    >
      <Prop kind={kind} />
      <Creature kind={kind} contained />
    </svg>
  );
}

export type SkyArt = "clear" | "cloud" | "fog" | "rain" | "snow" | "storm";
function SkyProp({ sky }: { sky: SkyArt }) {
  const sun = (
    <>
      <circle cx="126" cy="44" r="18" fill="var(--sunny, #FFD23F)" />
      <path
        d="M126 16 V22 M126 66 V72 M98 44 H104 M148 44 H154 M106 24 L110 28 M142 60 L146 64 M146 24 L142 28 M110 60 L106 64"
        stroke="#FFD23F"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  );
  const cloud = (y = 50, fill = "#FFFDF4") => (
    <path
      d={`M100 ${y + 18} Q96 ${y} 114 ${y} Q120 ${y - 14} 136 ${y - 8} Q154 ${y - 8} 154 ${y + 8} Q160 ${y + 18} 150 ${y + 22} H106 Q98 ${y + 22} 100 ${y + 18}Z`}
      fill={fill}
    />
  );
  switch (sky) {
    case "clear":
      return sun;
    case "cloud":
      return (
        <>
          <g transform="translate(-8 -10)">{sun}</g>
          {cloud(54)}
        </>
      );
    case "fog":
      return (
        <>
          {cloud(40)}
          <path d="M100 76 H152 M108 86 H146" stroke="#FFFDF4" strokeWidth="5" strokeLinecap="round" />
        </>
      );
    case "rain":
      return (
        <>
          {cloud(38, "var(--skyblue)")}
          <path d="M110 72 L106 82 M124 72 L120 82 M138 72 L134 82" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case "snow":
      return (
        <>
          {cloud(38)}
          <circle cx="110" cy="78" r="3.5" fill="#FFFDF4" />
          <circle cx="126" cy="86" r="3.5" fill="#FFFDF4" />
          <circle cx="140" cy="76" r="3.5" fill="#FFFDF4" />
        </>
      );
    case "storm":
      return (
        <>
          {cloud(36, "var(--lilac)")}
          <path d="M128 64 L118 80 H128 L122 94 L140 74 H130 L136 64Z" fill="#FFD23F" />
        </>
      );
  }
}

export function WeatherArt({ sky, className }: { sky: SkyArt; className?: string }) {
  return (
    <svg viewBox="0 0 160 100" className={className} aria-hidden="true">
      <SkyProp sky={sky} />
      <Creature kind="other" />
    </svg>
  );
}
