import { isWallTorch } from "./rooms";
import type { Thing } from "./engine";
import type { FunctionKind } from "./living-world";
export function propShape(t: Thing) {
  if ((t.id === "key" || t.id === "supply-key")) return "key";
  if (t.id === "chalk") return "chalk";
  if (t.id === "hammer" || t.tags.includes("tool") && t.tags.includes("metal")) return "tool";
  if (t.tags.includes("barrier")) return "screen";
  if (t.tags.includes("cloth")) return "cloth";
  if (t.tags.includes("wooden")) return "wood";
  if (t.tags.includes("flexible")) return "rope";
  if (t.tags.includes("edible")) return "food";
  return "bundle";
}
export const loosePropSize = (t: Thing) => t.id === "archive-thud-record" ? {height:64,aspect:1.1} : t.id === "lift-route-plan" ? {height:74,aspect:.95} : isWallTorch(t.id) ? t.position ? {height:24,aspect:3.23} : {height:65,aspect:.31} : ["works-pump","works-sluice","lift-winch","foundry-forge","foundry-basin","office-register","heart-manifold","heart-governor"].includes(t.id) ? {height:92,aspect:1.25} : t.id === "pens-harness" ? {height:72,aspect:1.05} : propShape(t) === "screen" ? { height: 92, aspect: 1.2 } : propShape(t) === "wood" ? { height: 38, aspect: 2 } : { height: 42, aspect: 1.1 };

/** Artwork only. The historical silhouettes above also place navigation
 * obstacles, so changing their sizes would change saved walks. */
export function displayPropShape(t: Thing, functions: readonly FunctionKind[] = []) {
  if (functions.includes("screen") && t.tags.includes("barrier")) return "screen";
  if (functions.includes("lever") && t.tags.includes("tool")) return "lever";
  if (functions.includes("lure")) return "lure";
  if (functions.includes("screen")) return "screen";
  if (functions.includes("lever")) return "lever";
  if (functions.includes("brace")) return t.tags.includes("barrier") ? "screen" : "brace";
  return propShape(t);
}
export function displayPropSize(t: Thing, functions: readonly FunctionKind[] = []) {
  const shape = displayPropShape(t, functions);
  return shape === "lure" ? {height:80,aspect:1.2} : shape === "lever" ? {height:58,aspect:1.2}
    : shape === "brace" ? {height:70,aspect:1.2} : shape === "screen" ? {height:92,aspect:1.2} : loosePropSize(t);
}
