import type { Thing, World } from './engine';
import type { Point } from './navigation';

export const UNDERCROFT_ROOM = 12;
export const SAFARI_ROOM = 13;
export const FACE_PASSAGE_ROOM = 14;
export const HIDDEN_COURT_ROOM = 15;
export const DISCOVERY_ROOMS = {
  [UNDERCROFT_ROOM]: { name: 'The Undercroft', art: '/living-dungeon/discovery/undercroft-v1.webp', watcher: null, door: 'undercroft-return', torch: 'undercroft-torch', goal: 'Read the clue, meet the keeper, and decide how to open the chest.', story: 'Below the stairs, a stone keeper waits beside a locked chest. A weathered plaque catches the torchlight. The stairway remains behind you.', example: 'Read the plaque and ask the Rune Keeper why this chest is locked.' },
  [SAFARI_ROOM]: { name: 'The River Crossing', art: '/living-dungeon/discovery/safari-river-v1.webp', watcher: null, door: 'safari-return', torch: 'safari-torch', goal: 'Reach the dry bank without ignoring the crocodiles.', story: 'Beyond the broken wall, warm light spills across a Kenyan savanna. You arrive on a shallow riverside ledge. Crocodiles patrol the water; a wildebeest watches from the dry bank.', example: 'Look at the river, the spare materials and the crocodiles. Help me find a crossing that uses my own idea.' },
  [FACE_PASSAGE_ROOM]: { name: 'The Face Passage', art: '/living-dungeon/discovery/face-passage-v1.webp', watcher: null, door: 'hidden-court-door', torch: 'face-passage-torch', goal: 'Find the concealed doorway, or return through the stone mouth.', story: 'The mouth opens into a narrow passage. Beneath a carved crescent, a worn inscription catches the light. Something in the stone seems to shift when you listen.', example: 'Read the inscription and investigate the concealed doorway.' },
  [HIDDEN_COURT_ROOM]: { name: 'The Hidden Court', art: '/living-dungeon/discovery/hidden-court-v1.webp', watcher: null, door: 'court-return', torch: 'court-torch', goal: 'Meet the rulers. Choose cooperation, a claim to the crown, or a way back.', story: 'King Aldren and Queen Iona receive travellers beyond the hidden door. A crown rests beneath their charter. They watch to see what kind of leader has found their court.', example: 'Ask the rulers what becoming a queen here would mean, and offer my own reason for trusting me.' },
} as const;

export type DiscoveryState = { wildebeestPoint?: Point; wallNeedsLine: boolean; mouthNeedsLine: boolean; version: 1; known: string[]; riverSide: 'ledge' | 'bank'; crocodilesDistracted: boolean; distractionUntil: number | null; wildebeestSettled: boolean; riding: boolean; royalConsent: boolean; crown: null | 'king' | 'queen'; chestLootReleased: boolean };
const object = (id: string, name: string, room: number, place: Thing['place'], tags: Thing['tags'], description: string): Thing => ({ id, name, room, place, tags, description, kind: 'object' });
const person = (id: string, name: string, room: number, place: Thing['place'], description: string): Thing => ({ id, name, room, place, tags: [], description, kind: 'person' });

/** Explicit forward boundary only. Never call this from an unmarked replay. */
export function seedDiscovery(w: World): World {
  if (w.discovery) throw new Error('These paths are already part of this journey.');
  w.discovery = { wallNeedsLine:false, mouthNeedsLine:false, version: 1, known: [], riverSide: 'ledge', crocodilesDistracted: false, distractionUntil: null, wildebeestSettled: false, riding: false, royalConsent: false, crown: null, chestLootReleased: false };
  if (w.living) w.living.suspicion = Array.from({ length: 16 }, (_, i) => w.living!.suspicion[i] ?? 0);
  w.things.push(
    object('discovery-stairs', 'Stairs to the Undercroft', 0, 'entry', ['open'], 'A side stairway goes down to a stone keeper and a locked chest. It does not go through Gary’s gate. You can explore alone and return for Milo.'),
    object('discovery-wall', 'Weakened outer wall', 0, 'gate', [], 'Loose mortar outlines a weak section. An intact carried hammer or metal levering tool can break it in a bold attempt. Beyond it is a short ledge and a strange river landscape; a high fall would not be safe.'),
    object('discovery-face', 'Stone face and mouth', 0, 'table', [], 'A decoration with a real hinge hidden beneath its lip. Inspect it before opening it with a carried metal tool or working lever, or climbing with a real safety line.'),
    person('rune-keeper', 'The Rune Keeper', UNDERCROFT_ROOM, 'table', 'A living stone guardian of the chest. The keeper can answer questions, negotiate, refuse or fight. The clue is on the actual plaque, not a password invented during dialogue.'),
    object('password-chest', 'Password chest', UNDERCROFT_ROOM, 'gate', ['wooden'], 'A fixed wooden chest with a speaking lock. Read the plaque to learn its actual clue, or give your own password guess. A wrong answer leaves it closed. Forcing it with a carried metal tool is a bold alternative.'),
    object('password-plaque', 'Weathered password plaque', UNDERCROFT_ROOM, 'table', ['metal'], 'A legible inscription beside the chest. Read it to learn the clue; its name does not reveal its contents.'),
    person('safari-crocodile', 'River crocodiles', SAFARI_ROOM, 'gate', 'Crocodiles patrol the crossing. They are animals, not English-speaking gate guards. Actual food can draw them away briefly; a rope, boards or a real construction can support a risky crossing.'),
    person('safari-wildebeest', 'The Wildebeest', SAFARI_ROOM, 'table', 'A wary animal on the dry bank. Reach that bank before feeding or riding it. Real food and a quiet approach can settle it; a spoken wish cannot teleport you onto its back.'),
    object('safari-river', 'River crossing', SAFARI_ROOM, 'gate', [], 'The ledge and the dry bank are separate sides. Use a real loose flexible line, wooden support or an actual distraction before crossing. Looking or walking on the ledge does not cross the water.'),
    object('safari-bank', 'Dry bank', SAFARI_ROOM, 'gate', [], 'Solid ground beyond the crocodile water. It becomes reached only after an actual checked crossing.'),
    object('safari-boards', 'Driftwood boards', SAFARI_ROOM, 'entry', ['wooden', 'portable'], 'One finite bundle of sound boards washed onto the ledge. They can support a crossing or become material for your own construction.'),
    object('safari-rope', 'Ledge safety line', SAFARI_ROOM, 'entry', ['flexible', 'portable'], 'One finite strong line beside the landing ledge. A crossing leaves it secured at the river until you detach it.'),
    object('safari-bait', 'Bundle of river fruit', SAFARI_ROOM, 'entry', ['edible', 'portable'], 'One finite food bundle. Give it to the crocodiles as a distraction, or save it for the wildebeest after reaching the bank. It is consumed by that use.'),
    object('face-return', 'Mouth to the Watch Room', FACE_PASSAGE_ROOM, 'entry', ['open'], 'The opened stone mouth returns to the Watch Room. This is a passage, not a move to an invented room.'),
    object('face-inscription', 'Passage inscription', FACE_PASSAGE_ROOM, 'table', ['metal'], 'Read this local inscription to learn where the concealed court doorway is.'),
    object('hidden-court-door', 'Concealed court doorway', FACE_PASSAGE_ROOM, 'gate', [], 'A real closed stone doorway. The inscription reveals its release; inspect that source before opening it.'),
    person('court-king', 'King Aldren', HIDDEN_COURT_ROOM, 'table', 'A ruler who can receive your actual words and deeds here. He may accept a credible offer of leadership, or refuse. His consent is not established by a player declaring a title.'),
    person('court-queen', 'Queen Iona', HIDDEN_COURT_ROOM, 'gate', 'A ruler who asks how a guest would care for this court. She can negotiate with you, and remembers actual local cooperation. She cannot know invisible acts elsewhere without being told.'),
    object('court-charter', 'Court charter', HIDDEN_COURT_ROOM, 'table', ['metal'], 'Read the charter before seeking the crown. Make a genuine local offer to protect the guests, or negotiate another credible way to earn a ruler’s cooperation.'),
    object('court-crown', 'Guest sovereign’s crown', HIDDEN_COURT_ROOM, 'gate', ['metal'], 'One real crown held in the court. An accepted claim awards it after the charter is read and a ruler actually accepts your offer. A bold theft can take the physical crown, but the rulers can resist and possession grants no royal title. Choose king or queen; the choice is a role, not control over other people.'),
  );
  for (const [number, room] of Object.entries(DISCOVERY_ROOMS)) {
    const index = Number(number);
    if (!w.things.some(t => t.id === room.door)) w.things.push(object(room.door, index === UNDERCROFT_ROOM ? 'Stairs to the Watch Room' : index === SAFARI_ROOM ? 'Return ledge' : 'Passage back', index, 'entry', ['open'], 'An actual return passage. It does not finish the main journey or move an absent companion.'));
    w.things.push(object(room.torch, index === SAFARI_ROOM ? 'Ledge lantern' : 'Wall torch', index, 'table', ['wooden', 'burning'], 'An actual flame lighting this place. Extinguishing it spends the real water or wet cloth you choose.'));
  }
  return w;
}
