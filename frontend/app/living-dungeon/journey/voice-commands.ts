import { ALCOVE, DEEPER_ROOMS, ROOMS } from './rooms';
import { HEART_ROOMS } from './heart-rooms';
import { DISCOVERY_ROOMS } from './discovery-rooms';

const destinationName = (name: string) => name.toLowerCase().replace(/[’]/g, "'").replace(/^the\s+/, '').trim();
const journeyDestinations = new Set([
  ...ROOMS, ALCOVE, ...Object.values(DEEPER_ROOMS), ...Object.values(HEART_ROOMS), ...Object.values(DISCOVERY_ROOMS),
].map(room => destinationName(room.name)).concat([
  'watchroom', 'guard room', 'stores', 'storeroom', 'storerooms', "kevin's storeroom", "quartermaster's stores",
  'archive', 'listening archive', 'threshold', 'supply alcove', 'supply closet',
  'works', 'waterworks', 'flooded works', 'pens', 'animal pens', 'beast pens', 'lift', 'elevator', 'old lift',
  'foundry', 'broken foundry', 'office', "overseer's office", 'overseer office', 'heart', 'heart chamber', 'dungeon heart',
  'undercroft', 'cellar', 'basement', 'river', 'river crossing', 'safari', 'savanna', 'kenyan safari', 'kenyan savanna',
  'face passage', 'stone passage', 'mouth passage', 'court', 'hidden court', 'royal court', "king's court", "queen's court",
  'surface', 'outside', 'home',
]));
/** Journey destinations need checked travel, not a free walk to a local prop.
 * Keep the original request intact so companions and route conditions survive. */
function isJourneyDestination(target: string) {
  const destination = target.replace(/\s+(?:with|without|via|through)\s+.+$/, '')
    .replace(/(?:\s+(?:alone|together|now|again|first|next))+$/, '');
  return journeyDestinations.has(destinationName(destination));
}

/** UI-only commands. Unmatched language remains an ordinary creative request. */
export type VoiceCommand =
  | { kind: "pause-queue" | "resume-queue" | "clear-queue" | "show-queue" | "stop" | "end" | "repeat" | "inventory" | "journal" | "room" | "details" | "next" | "back" | "intro" | "skip-intro" | "retry" | "zoom-in" | "zoom-out" | "fit" }
  | { kind: "inspect" | "walk"; target: string }
  | { kind: "pan"; direction: "left" | "right" | "up" | "down" }
  | { kind: "step"; direction: "left" | "right" | "up" | "down"; amount: number };

export function parseVoiceCommand(transcript: string): VoiceCommand | null {
  const text = transcript.toLowerCase().replace(/[’]/g, "'").replace(/[.!?]+$/g, "").trim()
    .replace(/^(?:hey\s+)?tilly[,!]?\s+/, "").replace(/^please\s+/, "").replace(/,?\s+please$/, "").trim();
  const commands: [VoiceCommand["kind"], RegExp][] = [
    ["pause-queue", /^(?:pause|stop|hold) (?:the |my )?(?:queue|queued (?:actions|ideas))$/],
    ["resume-queue", /^(?:resume|continue|restart) (?:the |my )?(?:queue|queued (?:actions|ideas))$/],
    ["clear-queue", /^(?:clear|cancel|remove) (?:the |my )?(?:queue|queued (?:actions|ideas))$/],
    ["show-queue", /^(?:(?:show|read)(?: me)? (?:the |my )?queue|what(?: is|'s) (?:in (?:the |my )?queue|queued))$/],
    ["zoom-in", /^(?:zoom in|closer view)$/],
    ["zoom-out", /^(?:zoom out|wider view)$/],
    ["fit", /^(?:show(?: me)? the whole room|fit (?:the )?room|reset (?:the )?(?:camera|view))$/],
    ["stop", /^(?:stop(?: there| that| talking| speaking| walking)?|wait(?: a moment| a second)?|hold on|cancel(?: that| the action| my idea)?)$/],
    ["end", /^(?:(?:end|exit|leave|stop) (?:voice (?:mode|play)|hands[- ]?free(?: mode)?)|(?:turn|switch) (?:the )?(?:microphone|mic) off|pause (?:the )?game)$/],
    ["retry", /^(?:retry(?: that| my idea| the (?:idea|request|recording))?|try (?:that|my idea|the request) again)$/],
    ["repeat", /^(?:repeat(?: that| your reply| the reply)?|say that again|what did you say)$/],
    ["inventory", /^(?:(?:show|open)(?: me)? (?:my |the )?(?:inventory|satchel|belongings)|what (?:am i carrying|do i have(?: with me)?|is in my (?:satchel|inventory))|inventory)$/],
    ["journal", /^(?:(?:show|open)(?: me)? (?:my |the )?(?:journal|promises|agreements)|what (?:have i promised|are my promises)|journal)$/],
    ["room", /^(?:(?:go )?back to (?:the )?room|show(?: me)? (?:the )?room|close (?:this|the panel|the journal|the inventory|the details))$/],
    ["details", /^(?:read (?:the )?(?:rest|full reply)|(?:show|open)(?: me)? (?:the )?(?:details|full (?:reply|details))|tell me more)$/],
    ["next", /^(?:next(?: page| part)?|read (?:the )?next(?: page| part)?|keep reading)$/],
    ["back", /^(?:previous(?: page| part)?|go back a page|read (?:the )?previous(?: page| part)?)$/],
    ["intro", /^(?:how (?:do i|to) play|explain (?:the game|how to play)|(?:show|repeat|restart) (?:the )?(?:introduction|intro|tutorial))$/],
    ["skip-intro", /^(?:skip (?:the )?(?:introduction|intro|tutorial)|(?:let'?s|start) play(?:ing)?)$/],
  ];
  for (const [kind, pattern] of commands) if (pattern.test(text)) return { kind } as VoiceCommand;
  // A compound or hypothetical request must never silently lose its second half.
  if (/\b(?:and|then|if|unless|before|after|but)\b/.test(text)) return null;
  const pan = text.match(/^(?:pan|move) (?:the )?(?:camera|view) (left|right|up|down)$/);
  if (pan) return { kind: "pan", direction: pan[1] as "left" | "right" | "up" | "down" };
  const inspect = text.match(/^(?:inspect|examine|look at|take a look at|show me) (?:the )?(.+)$/);
  if (inspect) return { kind: "inspect", target: inspect[1] };
  const step = text.match(/^(?:(?:walk|move|go|step) )?(?:(?:a little|a bit|a few steps?) (?:to (?:the )?)?|to (?:the )?)(left|right|up|down)$/);
  if (step) return { kind: "step", direction: step[1] as "left" | "right" | "up" | "down", amount: 0.06 };
  const walk = text.match(/^(?:walk|move|go) (?:over |closer )?to (?:the )?(.+)$/);
  if (walk && !isJourneyDestination(walk[1]) && !/\b(?:room|archive|stores|surface|below|back|home|alcove|exit|gate|door|stairs)\b/.test(walk[1])) return { kind: "walk", target: walk[1] };
  return null;
}
