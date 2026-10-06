import type { RoomBeat, RoomTurn } from "./room-events";

/** Only actual loose-item collection may wait for its spoken receipt. A gift,
 * theft, preparation, conversation or consequence keeps its existing timeline. */
export function narratedPickupBatch(moment: RoomTurn): boolean {
  if (moment.interruption) return false;
  const pickups = new Set<string>();
  const pickup = (beat: RoomBeat) => beat.kind === "transfer" && !beat.preparation
    && beat.item?.kind === "object" && beat.item.place === "player"
    && beat.interaction?.kind === "handover" && beat.interaction.actor === "player"
    && beat.interaction.gesture === "pickup" && !beat.interaction.partner;
  for (const beat of moment.beats) {
    if (pickup(beat)) pickups.add(beat.target);
    else {
      // Milo's existing agreement can add checked following walks between
      // pickups. This is not a new helper task or a transfer made by Milo.
      const followingMilo = beat.target === "milo" && !beat.interaction
        && ["following", "blocked"].includes(beat.frame?.company?.status ?? "");
      if (beat.kind !== "approach" || !(beat.target === "player" || followingMilo) || !beat.route?.length || beat.preparation) return false;
    }
  }
  return pickups.size >= 2;
}
