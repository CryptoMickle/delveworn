import type { World } from "./engine";
import { hasLockedChain } from "./restraint-description";
import { characterCapabilities } from "./world-rules";

export type CampaignArrival = {
  lines: { speaker: "milo" | "gary"; text: string }[];
  hint: string;
};
/** An authored first look, not a turn, promise, timer or change to the world. */
export function campaignArrival(world: World): CampaignArrival | null {
  const milo = world.things.find(t => t.id === "milo" && (t.room === 0 || t.room === "party"));
  const gary = world.things.find(t => t.id === "gary" && t.room === 0);
  if (!world.campaign || world.room !== 0 || world.turn !== 0 || world.won || !milo || !gary
    || !hasLockedChain(world, milo) || !characterCapabilities(world, "milo").canSpeak
    || !characterCapabilities(world, "gary").canSpeak || !characterCapabilities(world, "player").canSpeak) return null;
  return {
    lines: [
      { speaker: "milo", text: "The inspector. Finally. Please look disappointed." },
      { speaker: "gary", text: "An inspection? What are you here to inspect?" },
    ],
    hint: "Tell me what you want to try. Play along, tell Gary the truth, or try something of your own.",
  };
}
