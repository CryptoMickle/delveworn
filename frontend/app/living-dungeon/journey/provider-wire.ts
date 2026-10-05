import { validProposal, type Effect, type Proposal } from "./engine";

type Field = Exclude<keyof Effect, "kind">;
/** This is a transport format only. Journalled effects keep all nine fields. */
export const wireFields: Record<Effect["kind"], readonly Field[]> = {
  tag: ["target", "tag", "enabled", "materials"], move: ["target", "place"],
  craft: ["materials", "name", "traits", "text", "place"],
  "forge-guard": ["target", "materials", "name", "traits", "text", "place"],
  "forge-pry": ["target", "materials", "name", "traits", "text", "place"],
  operate: ["target", "name", "tag", "enabled", "materials", "text", "place"],
  help: ["target", "name", "materials", "place"],
  agreement: ["target", "name", "materials", "text"],
  promise: ["target", "name", "materials"], place: ["target", "name", "materials"],
  sword: ["target", "name", "materials"], contact: ["target", "name"],
  say: ["target", "text"], reflect: ["target", "text"], remember: ["text"],
  read: ["target", "name"], forget: ["target"], consume: ["target"],
  sound: ["target"], detach: ["target"], trigger: ["target"], travel: ["target"],
  rest: ["target"], rearm: ["target"], defend: ["target"], retreat: ["target"],
  pour: ["target", "materials"], smother: ["target", "materials"],
  muffle: ["target", "materials"], brace: ["target", "materials"],
  connect: ["target", "materials"], repair: ["target", "materials"],
  climb: ["target", "materials"], unshackle: ["target", "materials"],
  "fit-repair": ["target", "materials"], "assist-repair": ["target", "materials"],
  throw: ["target", "materials"], strike: ["target", "materials"],
  disarm: ["target", "materials"], wait: [],
};

type FieldSchema = Record<string, unknown>;
export function compactEffectDefinitions(fields: Record<keyof Effect, FieldSchema>) {
  return Object.fromEntries(Object.entries(fields).filter(([field]) => field !== "kind").map(([field, definition]) => [`effect_${field}`, definition]));
}
/** Group identical shapes to keep the stable schema small. Every variant remains
 * strict: all its fields are required and additional properties are forbidden. */
export function compactEffectSchema(fields: Record<keyof Effect, FieldSchema>, allowed: readonly string[]) {
  const groups = new Map<string, { kinds: string[]; fields: readonly Field[] }>();
  if (!fields.kind) throw new Error("Missing effect field definitions");
  for (const kind of allowed) {
    if (!Object.hasOwn(wireFields, kind)) throw new Error("Unknown effect schema");
    const selected = wireFields[kind as Effect["kind"]], key = selected.join(",");
    const group = groups.get(key) ?? { kinds: [], fields: selected };
    group.kinds.push(kind); groups.set(key, group);
  }
  return { anyOf: [...groups.values()].map(group => ({
    type: "object", additionalProperties: false, required: ["kind", ...group.fields],
    properties: { kind: { type: "string", enum: group.kinds }, ...Object.fromEntries(group.fields.map(field => [field, { $ref: `#/$defs/effect_${field}` }])) },
  })) };
}

/** Accept old complete provider fixtures unchanged, or expand one strict compact
 * format. Do not strip unexpected fields, mix the formats, or guess missing
 * meaningful fields. All expanded values pass the existing full validator. */
export function expandProviderProposal(value: unknown, allowed: readonly string[]): Proposal | null {
  if (validProposal(value)) return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.effects) || candidate.effects.length === 0) return null;
  const effects: Record<string, unknown>[] = [];
  for (const raw of candidate.effects) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const effect = raw as Record<string, unknown>, kind = effect.kind;
    if (typeof kind !== "string" || !allowed.includes(kind) || !Object.hasOwn(wireFields, kind)) return null;
    const required = ["kind", ...wireFields[kind as Effect["kind"]]];
    const actual = Object.keys(effect).sort().join();
    const legacyOperate = kind === "operate" && actual === required.filter(field => field !== "text" && field !== "place").sort().join();
    if (actual !== [...required].sort().join() && !legacyOperate) return null;
    effects.push({ target: "", tag: "quiet", enabled: false, place: kind === "read" ? "player" : "table", materials: [], name: "", traits: [], text: "", ...effect });
  }
  const expanded = { ...candidate, effects };
  return validProposal(expanded) ? expanded : null;
}

export const COMPACT_OUTPUT_INSTRUCTIONS = `
Provider output format: each effect uses ONLY the fields required by its kind's schema variant. Do not print irrelevant fields or filler defaults. The server restores unchanged engine defaults (empty strings/arrays, quiet, false, table; read uses player). Names, chosen materials, operators, speaker identity, promises and future intents must retain their exact meaning.
operate.text preserves an actual password, court pledge or chosen royal role for checked discovery operations. Ordinary NPC operations use an empty text string.
Keep understanding to one short action sentence. Leave assumption empty unless there is a real uncertain premise worth stating. Leave reason empty for an ordinary ready action unless an important consequence needs explaining. For clarify, reason asks one concrete missing-choice question. For advice, the complete substantive answer belongs in reflect.text. NPC dialogue is concise exact speech with a real answer, never a direction or an omitted condition. Brevity must not discard player intent, consent, uncertainty or consequences.
`;

/** Optional provider usage is diagnostic only. Arbitrary provider metadata and
 * numeric-looking strings never reach callers or response headers. */
export type ProviderUsage = Partial<Record<"inputTokens" | "outputTokens" | "totalTokens" | "cachedInputTokens", number>>;
export function providerUsage(body: unknown): ProviderUsage {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {};
  const usage = (body as { usage?: unknown }).usage;
  if (!usage || typeof usage !== "object" || Array.isArray(usage)) return {};
  const u = usage as Record<string, unknown>, details = u.input_tokens_details;
  const cached = details && typeof details === "object" && !Array.isArray(details) ? (details as Record<string, unknown>).cached_tokens : undefined;
  const result: ProviderUsage = {};
  for (const [key, value] of [["inputTokens", u.input_tokens], ["outputTokens", u.output_tokens], ["totalTokens", u.total_tokens], ["cachedInputTokens", cached]] as const) {
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000_000) result[key] = value;
  }
  return result;
}
