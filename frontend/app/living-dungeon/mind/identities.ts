import { characterName } from "../character-identity";
import { favorsStart } from "./campaign";
import { FAMILY_COPY } from "./catalogue";
import type { Entity, Family, Relationship, Room, Run } from "./types";

/** Presentation identities are shared by the board, prose and AI context.
 * Historical world names stay immutable: changing them would invalidate saved plans. */
export const GUARDIAN_CAST = {
  bell: { type: 1, room: 1, name: "Gary", species: "Goblin" },
  kiln: { type: 2, room: 11, name: "Brutus", species: "Orc" },
  archive: { type: 1, room: 11, name: "Gribnob the Unqualified", species: "Goblin" },
  bridge: { type: 2, room: 1, name: "Thud", species: "Orc" },
  garden: { type: 0, room: 21, name: "Velvet Rot", species: "Zombie" },
  tribunal: { type: 2, room: 21, name: "Gronk", species: "Orc" },
  reservoir: { type: 0, room: 11, name: "Miss Morgue", species: "Zombie" },
} as const;

export const KEVIN_NAME = "Quartermaster Kevin";
export const MILO = {
  name: "Milo Wrongturn",
  title: "Cartographer",
  quote: "I’m not lost. The corridor is.",
  rescuedQuote: "Thank you. I’m marking this room ‘avoid’.",
  story: "A gnome cartographer who insists his maps are correct. Gary caught him measuring the exits.",
} as const;
export const NELL = {
  name: "Nell Quill",
  title: "Archive keeper",
  quote: "I corrected his spelling. He called it treason.",
  story: "Nell keeps the archive in order. Gribnob locked her up after she corrected his incident report.",
} as const;
export const isNell = (room: Room, entity: Entity) => room.family === "archive" && entity.role === "captive";
export const KEVIN_RELATIONSHIP = "kiln";
export const guardianCast = (family: Family) => family === "echo" ? null : GUARDIAN_CAST[family];
export const isKevin = (room: Room, entity: Entity) => room.family === "kiln" && entity.role === "captive";
export const isMilo = (room: Room, entity: Entity) => room.family === "bell" && entity.role === "captive";
export const isMiloEcho = (room: Room, entity: Entity) => room.family === "echo" && entity.role === "captive";
export function miloDescription(freed: boolean) {
  return freed ? `“${MILO.rescuedQuote}” Milo is free and heading for the stairs.` : `${MILO.story} Get close and open his chain to free him.`;
}

const aliases = new Map<string, string>([
  ...Object.entries(GUARDIAN_CAST).map(([family, cast]) => [FAMILY_COPY[family as keyof typeof GUARDIAN_CAST].guardian, `${cast.name} · ${cast.species}`] as [string, string]),
  [FAMILY_COPY.kiln.captive, KEVIN_NAME],
  [FAMILY_COPY.bell.captive, `${MILO.name} · ${MILO.title}`],
  [FAMILY_COPY.echo.captive, "Milo’s Echo"],
  [FAMILY_COPY.archive.captive, `${NELL.name} · ${NELL.title}`],
]);
const companionCopy = new Map<string, string>([
  ["I was part of what waits beneath us. Teach me another way.", "I know these tunnels. You decide how we get through them together."],
  ["I know the weight of your hand. Not why it trembles. What should I remember first?", "I'm Tilly. I know these tunnels better than I know you. How should we get through them together?"],
  ["The journey taught the relic that your survival is its responsibility, too.", "The journey taught Tilly that your survival is her responsibility, too."],
  ["The relic flew to the captive and caught the blow in its light.", "Tilly flew to the captive and caught the blow in her light."],
  ["health; it spent 3 energy.", "health; she spent 3 energy."],
]);
export const displayName = (name: string) => aliases.get(name) ?? name;
export function entityName(room: Room, entity: Entity): string {
  if (entity.role === "echo" || entity.role === "observer") return characterName({id:entity.role === "echo" ? "echo" : "witness",name:entity.name});
  if (entity.role === "evidence" && room.goal === "evidence") return "The Missing Record";
  const cast = entity.role === "guardian" && guardianCast(room.family);
  if (isMiloEcho(room, entity)) return "Milo’s Echo";
  return cast ? `${cast.name} · ${cast.species}` : isKevin(room, entity) ? KEVIN_NAME : displayName(entity.name);
}

export function witnessName(run: Run, roomIndex: number, id: string): string {
  const present = roomIndex === run.room.index && run.room.entities.find(e => e.id === id);
  if (present) return entityName(run.room, present);
  const family = run.history[roomIndex];
  if (!family) return "A witness";
  if (id === "guardian") return displayName(FAMILY_COPY[family].guardian);
  if (id === "captive") return displayName(FAMILY_COPY[family].captive);
  return id === "observer" ? roomIndex > 11 ? "The Wandering Scribe" : "The One-Handed Scribe" : "Another Witness";
}

/** Only use on authored world prose, never player input or personal maneuver names.
 * Quoted maneuver names inside historical facts are preserved verbatim. */
export function worldText(text: string): string {
  return text.split(/(“[^”]*”)/g).map((part, index) => {
    if (index % 2) return part;
    for (const [from, to] of aliases) part = part.replaceAll(from, to);
    for (const [from, to] of companionCopy) part = part.replaceAll(from, to);
    return part.replace(/\bRook\b/g, "Tilly").replace(/\b(?:The|the) relic\b/g, "Tilly").replace(/\b[Rr]elic energy\b/g, "energy");
  }).join("");
}

/** Room subtitles are authored, unlike quoted maneuver names in journal prose.
 * Match this historical subtitle exactly; never rewrite a saved room or arbitrary quote. */
export function roomSubtitle(text: string): string {
  const historical = "I was part of what waits beneath us. Teach me another way.";
  if (text === `“${historical}”`) return `“${companionCopy.get(historical)}”`;
  return worldText(text);
}

export function favorAvailability(run: Run, relationship: Relationship) {
  const reason = run.status !== "playing" ? "Return to the chamber before calling in a favour."
    : run.activePlan ? "Finish or stop your plan before calling in a favour."
    : relationship.debt < 1 ? "No favours owed. Help them again to earn another."
    : run.room.index < favorsStart(run) ? `Supply routes open in chamber ${favorsStart(run) + 1}. Your favour will wait.`
    : run.facts.some(f => f.room === run.room.index && f.actor === relationship.id && f.kind === "choice") ? "Already helped in this chamber. Another favour must wait until the next."
    : null;
  return { reason, supplies: !reason && run.player.potions < 4, silence: !reason && !!run.room.entities.find(e => e.id === "relay")?.active };
}
