const AVATAR_COLORS = [
  "#8C4611",
  "#2B546A",
  "#2A4B17",
  "#5C1D2E",
  "#341352",
  "#9E2A2B",
];

// The same person always gets the same colour
export function avatarColor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U"
  );
}
