// Secondary characters: big flat shapes cropped by a card edge. Each has its own face; text never sits on them.
type Shape = "dome" | "circle" | "blob" | "tall" | "wedge";
type Eyes = "open" | "wink" | "sleepy" | "lidded";
type Mouth = "none" | "o" | "smirk" | "flat";

const BODY: Record<Shape, string> = {
  dome: "M0 220 V118 A100 100 0 0 1 200 118 V220Z",
  circle: "M100 0 A100 100 0 1 1 99.9 0Z",
  blob: "M14 220 C-6 130 34 34 112 22 C176 12 206 78 198 140 C194 180 186 220 186 220Z",
  tall: "M30 0 H170 A30 30 0 0 1 200 30 V240 H0 V30 A30 30 0 0 1 30 0Z",
  wedge: "M0 30 Q0 0 34 6 L190 60 Q210 66 204 96 L176 220 H0Z",
};

export function Peeker({
  shape,
  color,
  eyes = "open",
  mouth = "none",
  look = [0, 0],
  nose = false,
  className,
}: {
  shape: Shape;
  color: string;
  eyes?: Eyes;
  mouth?: Mouth;
  look?: [number, number];
  nose?: boolean;
  className?: string;
}) {
  const [dx, dy] = look;
  const L = { cx: 74, cy: 96, r: 34 };
  const R = { cx: 136, cy: 100, r: 28 };
  const open = (e: typeof L, k: string) => (
    <g key={k}>
      <circle cx={e.cx} cy={e.cy} r={e.r} fill="#FFFDF4" />
      <circle cx={e.cx + dx * e.r * 0.4} cy={e.cy + dy * e.r * 0.4} r={e.r * 0.52} fill="var(--ink)" />
      <circle cx={e.cx + dx * e.r * 0.4 + e.r * 0.2} cy={e.cy + dy * e.r * 0.4 - e.r * 0.22} r={e.r * 0.16} fill="#fff" />
    </g>
  );
  const closed = (e: typeof L, k: string) => (
    <path key={k} d={`M${e.cx - e.r * 0.8} ${e.cy} Q${e.cx} ${e.cy + e.r * 0.7} ${e.cx + e.r * 0.8} ${e.cy}`} stroke="var(--ink)" strokeWidth="9" strokeLinecap="round" fill="none" />
  );
  const lid = (e: typeof L, k: string) => (
    <path key={k} d={`M${e.cx - e.r - 2} ${e.cy - 2} A${e.r + 2} ${e.r + 2} 0 0 1 ${e.cx + e.r + 2} ${e.cy - 2} Z`} fill={color} />
  );
  return (
    <svg viewBox="0 0 210 220" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden="true">
      <path d={BODY[shape]} fill={color} />
      {/* brows, deliberately uneven */}
      {eyes !== "sleepy" && (
        <>
          <path d="M44 50 Q72 34 100 46" stroke="var(--ink)" strokeWidth="11" strokeLinecap="round" fill="none" />
          <path d="M116 60 Q140 54 162 64" stroke="var(--ink)" strokeWidth="11" strokeLinecap="round" fill="none" />
        </>
      )}
      {eyes === "sleepy" ? [closed(L, "l"), closed(R, "r")] : eyes === "wink" ? [open(L, "l"), closed(R, "r")] : [open(L, "l"), open(R, "r")]}
      {eyes === "lidded" && [lid(L, "ll"), lid(R, "lr")]}
      {nose && (
        <>
          <circle cx="98" cy="146" r="4.5" fill="var(--ink)" />
          <circle cx="114" cy="146" r="4.5" fill="var(--ink)" />
        </>
      )}
      {mouth === "o" && <ellipse cx="104" cy="162" rx="8" ry="10" fill="var(--ink)" />}
      {mouth === "smirk" && <path d="M98 160 Q118 170 134 154" stroke="var(--ink)" strokeWidth="8" strokeLinecap="round" fill="none" />}
      {mouth === "flat" && <path d="M92 160 H118" stroke="var(--ink)" strokeWidth="8" strokeLinecap="round" />}
    </svg>
  );
}
