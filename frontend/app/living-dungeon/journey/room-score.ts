export type RoomScore = "lantern" | "hearth" | "archive" | "iron" | "river" | "crown";

// Indices follow the saved room IDs, including the original surface exit at 4.
const scores: readonly RoomScore[] = [
  "lantern", // The Watch Room
  "hearth",  // Kevin's Stores
  "archive", // The Listening Archive
  "iron",    // Echo's Threshold
  "crown",   // Surface
  "lantern", // The Supply Alcove
  "river",   // The Flooded Works
  "iron",    // The Beast Pens
  "lantern", // The Old Lift
  "iron",    // The Broken Foundry
  "archive", // The Overseer's Office
  "crown",   // The Dungeon Heart
  "archive", // The Undercroft
  "river",   // The River Crossing
  "lantern", // The Face Passage
  "crown",   // The Hidden Court
];

export function scoreForRoom(room: number): RoomScore {
  return scores[room] ?? "lantern";
}

export function scoreUrl(score: RoomScore): string {
  return `/living-dungeon/music/${score}.mp3`;
}
