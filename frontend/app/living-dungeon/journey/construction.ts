import type { Effect } from "./engine";

/** New forging actions record intent separately from the player's chosen name.
 * The original craft action keeps its historical interpretation during replay. */
export const forgingKinds = ["forge-guard", "forge-pry"] as const;
export const isForging = (e: Pick<Effect, "kind">) => e.kind === "forge-guard" || e.kind === "forge-pry";
export const isConstruction = (e: Pick<Effect, "kind">) => e.kind === "craft" || isForging(e);
