// Named photo avatars for the Kids Today cards. Public files only; no browser identity storage.
export type ChildAvatar = { src: string; ring: string; alt: string };

const BY_NAME: Record<string, ChildAvatar> = {
  альберт: { src: "/kids/albert.jpg", ring: "var(--lilac)", alt: "Альберт" },
  лаура: { src: "/kids/laura.jpg", ring: "var(--coral)", alt: "Лаура" },
};

export function childAvatar(name: string): ChildAvatar | null {
  const key = name.trim().toLowerCase();
  if (BY_NAME[key]) return BY_NAME[key]!;
  for (const [k, v] of Object.entries(BY_NAME)) {
    if (key.startsWith(k) || k.startsWith(key)) return v;
  }
  return null;
}
