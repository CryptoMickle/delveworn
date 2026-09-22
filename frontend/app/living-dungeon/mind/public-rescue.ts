import { hasDeliveredRescueReport, hasWitnessedRescue } from "./ai-plan-check";
import { captiveLabel } from "./decisions";
import { entity } from "./world";
import type { Run } from "./types";

/** Explicit player-chosen subgoals; never silently replace a free-form request. */
export function publicRescueStage(run: Run) {
  const captive = entity(run.room, "captive");
  if (run.room.goal !== "story" || run.room.escaped || run.status !== "playing" || hasDeliveredRescueReport(run) || !captive?.active || !entity(run.room, "relay")?.active) return null;
  if (!captive.freed) return {
    stage: 1, label: "Ask Tilly to plan a witnessed rescue",
    detail: `${run.room.solved ? "Another report has already opened the way onward. This rescue is optional. " : ""}First free the captive where a guard or scribe can see it. Review and approve that plan. Then ask Tilly to get the report through.`,
    prompt: `Free ${captiveLabel(run)} where a surviving guard or scribe can witness the actual rescue. Keep the conduit open and do not attack anyone. This is only step one: do not wait for report delivery yet.`,
  };
  if (!hasWitnessedRescue(run)) return {
    stage: 0, label: "The rescue has no surviving reporter",
    detail: "The captive is free, but no surviving guard or scribe saw the rescue. You can show them another action or close the conduit. Tilly cannot invent a witness.", prompt: "",
  };
  return {
    stage: 2, label: "Ask Tilly to get the rescue report through",
    detail: "Someone saw the rescue. Now plan how that witness can reach the conduit and deliver it. The report is not delivered yet.",
    prompt: "Deliver a witness report of the captive's actual rescue in this room. Use a witness who saw the release. Keep the conduit open and do not attack anyone. Move closer to the conduit if needed and wait only until that rescue report arrives.",
  };
}
