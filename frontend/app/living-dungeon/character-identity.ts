/** Display and AI names only. Persistent entity ids and historical world names
 * remain unchanged so old journeys replay exactly as before. */
export const CHARACTER_IDENTITIES = {
  witness: { name: "Miss Morgue", role: "Witness" },
  echo: { name: "The Chairman Below", role: "Echo" },
} as const;
export function characterIdentity(id: string) {
  return CHARACTER_IDENTITIES[id as keyof typeof CHARACTER_IDENTITIES];
}
export function characterName(person: { id: string; name: string }): string {
  const identity = characterIdentity(person.id);
  return identity ? `${identity.name} (${identity.role})` : person.name;
}
export const CHARACTER_NAME_INSTRUCTIONS = "The Witness is Miss Morgue (Witness); Echo is The Chairman Below (Echo). These are the same original Delveworn characters, not new people. Use their original names in conversation; Witness and Echo remain understood role aliases. Use the unchanged entity ids witness and echo in effects. Never change identity, past actions or relationships because a player uses either name.";

/** Relabel the speaker of a stored dialogue line without rewriting its quote. */
export function characterDialogue(line: string): string {
  return line.replace(/^(The Witness|Echo): (?=“)/, (_, name: string) => `${characterName({id:name === "Echo" ? "echo" : "witness",name})}: `);
}
