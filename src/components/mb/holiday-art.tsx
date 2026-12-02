import type { HolidayTheme } from "@/lib/spain-holidays";
import { HolidayCat } from "./holiday-cat";

const MOCK_ART: Partial<Record<HolidayTheme, string>> = {
  diada: "/holidays/diada-art.jpg",
  espana: "/holidays/espana-art.jpg",
  navidad: "/holidays/navidad-art.jpg",
  ano: "/holidays/ano-nuevo-art.jpg",
};

/** Flat collage art for each poster theme — mockup crops for the four pillars, SVG for the rest. */
export function HolidayArt({ theme }: { theme: HolidayTheme }) {
  const photo = MOCK_ART[theme];
  if (photo) {
    return (
      <div className="hz-art-scene hz-art-photo-wrap">
        <img src={photo} alt="" className="hz-art-photo" draggable={false} />
      </div>
    );
  }

  switch (theme) {
    case "reyes":
      return (
        <div className="hz-art-scene hz-reyes">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <path d="M30 70 L40 30 L55 55 L70 20 L85 55 L100 30 L110 70 Z" fill="#fde68a" stroke="#111" strokeWidth="2" />
            <rect x="40" y="70" width="60" height="10" fill="#111" />
            <circle cx="70" cy="48" r="6" fill="#ef4444" />
          </svg>
          <HolidayCat className="hz-cat-corner" />
        </div>
      );
    case "merce":
      return (
        <div className="hz-art-scene hz-merce">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <circle cx="70" cy="40" r="28" fill="#f59e0b" />
            <path d="M40 78 Q70 40 100 78" fill="#111" />
            <rect x="62" y="20" width="16" height="26" fill="#111" />
          </svg>
          <HolidayCat className="hz-cat-corner" />
        </div>
      );
    case "joan":
      return (
        <div className="hz-art-scene hz-joan">
          <span className="hz-fire" />
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <path d="M30 80 Q50 30 70 80 Q90 30 110 80" fill="#f97316" stroke="#111" strokeWidth="2" />
            <circle cx="70" cy="28" r="8" fill="#fde68a" />
          </svg>
        </div>
      );
    case "trabajo":
      return (
        <div className="hz-art-scene hz-trabajo">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <rect x="30" y="35" width="80" height="40" fill="#fff" stroke="#111" strokeWidth="3" />
            <path d="M45 35 V25 H95 V35" stroke="#111" strokeWidth="3" fill="none" />
            <circle cx="70" cy="55" r="8" fill="#ef4444" />
          </svg>
        </div>
      );
    case "constitucion":
      return (
        <div className="hz-art-scene hz-constitucion">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <rect x="40" y="20" width="60" height="55" fill="#fff" stroke="#111" strokeWidth="3" />
            <path d="M50 35 H90 M50 48 H90 M50 61 H78" stroke="#111" strokeWidth="3" />
          </svg>
        </div>
      );
    case "inmaculada":
      return (
        <div className="hz-art-scene hz-inmaculada">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <circle cx="70" cy="36" r="16" fill="#fde68a" stroke="#111" strokeWidth="2" />
            <path d="M50 80 Q70 48 90 80 Z" fill="#fff" stroke="#111" strokeWidth="2" />
          </svg>
        </div>
      );
    case "carnaval":
      return (
        <div className="hz-art-scene hz-carnaval">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <ellipse cx="70" cy="48" rx="34" ry="22" fill="#ec4899" stroke="#111" strokeWidth="3" />
            <circle cx="58" cy="48" r="6" fill="#111" />
            <circle cx="82" cy="48" r="6" fill="#111" />
            <path d="M40 30 Q70 10 100 30" stroke="#fde68a" strokeWidth="4" fill="none" />
          </svg>
        </div>
      );
    case "santa":
      return (
        <div className="hz-art-scene hz-santa">
          <svg viewBox="0 0 140 90" className="hz-full" aria-hidden="true">
            <path d="M30 70 L70 20 L110 70 Z" fill="#fff" stroke="#111" strokeWidth="3" />
            <circle cx="70" cy="48" r="10" fill="#ef4444" />
          </svg>
        </div>
      );
    default:
      return (
        <div className="hz-art-scene hz-generic">
          <HolidayCat className="hz-cat-center" />
        </div>
      );
  }
}
