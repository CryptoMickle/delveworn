import type { Thing } from "./engine";
export function propShape(t: Thing) {
  if (t.id === "key") return "key";
  if (t.id === "chalk") return "chalk";
  if (t.id === "hammer" || t.tags.includes("tool") && t.tags.includes("metal")) return "tool";
  if (t.tags.includes("barrier")) return "screen";
  if (t.tags.includes("cloth")) return "cloth";
  if (t.tags.includes("wooden")) return "wood";
  if (t.tags.includes("flexible")) return "rope";
  if (t.tags.includes("edible")) return "food";
  return "bundle";
}
export const loosePropSize = (t: Thing) => propShape(t) === "screen" ? { height: 92, aspect: 1.2 } : propShape(t) === "wood" ? { height: 38, aspect: 2 } : { height: 42, aspect: 1.1 };
