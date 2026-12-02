// Named photo avatars for Kids Today. Bundled assets so the published app always includes them.
import albertUrl from "@/assets/kids/albert.jpg";
import lauraUrl from "@/assets/kids/laura.jpg";

export type ChildAvatar = { src: string; ring: string; alt: string };

const BY_NAME: Record<string, ChildAvatar> = {
  альберт: { src: albertUrl, ring: "var(--lilac)", alt: "Альберт" },
  albert: { src: albertUrl, ring: "var(--lilac)", alt: "Альберт" },
  лаура: { src: lauraUrl, ring: "var(--coral)", alt: "Лаура" },
  laura: { src: lauraUrl, ring: "var(--coral)", alt: "Лаура" },
};

function norm(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function childAvatar(name: string): ChildAvatar | null {
  const key = norm(name);
  if (BY_NAME[key]) return BY_NAME[key]!;
  for (const [k, v] of Object.entries(BY_NAME)) {
    if (key.startsWith(k) || k.startsWith(key) || key.includes(k)) return v;
  }
  return null;
}
