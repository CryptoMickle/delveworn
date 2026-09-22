import type { PlanConstraint, PlanGoal } from "./ai-plan-check";
import { envelope, MAX_JOURNAL, MAX_SAVE_BYTES } from "./storage";
import { PRINCIPLES } from "./catalogue";
import { currentBinding, isOperation } from "./protocol";
import type { Binding, Family, Operation, Plan, PrincipleId, Run, SaveEnvelope, Scope } from "./types";

export type MindRequest = { task: "plan" | "teach" | "reflect" | "director"; text: string; binding: Binding; save: SaveEnvelope };
export type AiAttemptDiagnostic = { attempt: number; stage: "generation" | "validation"; elapsedMs: number; outcome: "accepted" | "goal-unmet" | "constraint-violated" | "illegal-plan" | "clarification" | "unusable" | "timeout" | "incomplete" | "invalid-output" | "too-large" | "provider-error" };
/** Bounded, text-free request diagnostics. Never persisted in expedition saves. */
export type AiDiagnostics = { elapsedMs: number; attempts: AiAttemptDiagnostic[] };
export type MindReply = { diagnostics?: AiDiagnostics; source: "ai" | "cache" | "fallback"; binding: Binding; plan: Plan | null; teaching: { principle: PrincipleId; scope: Scope } | null; family: Family | null; line: string; reason: string | null; usage: { model: string; input: number; output: number } | null };
export const AI_TEXT_LIMIT = 400;
export const AI_SESSION_LIMIT = 40;
export const AI_MAX_BODY_BYTES = MAX_SAVE_BYTES + 8192;
export const FALLEN_GUIDANCE = "Return to the entrance before making plans or changing Tilly’s lessons. You can still inspect the room and read your memories.";
export function aiRequestBlock(run: Run, calls: number): string | null {
  if (run.status === "fallen") return FALLEN_GUIDANCE;
  if (calls >= AI_SESSION_LIMIT) return "You have used this session’s 40 AI requests. Manual plans still work. A page reload starts a new AI session.";
  if (run.journal.length > MAX_JOURNAL || new TextEncoder().encode(JSON.stringify(envelope(run))).length > MAX_SAVE_BYTES) return "This expedition has reached the saved-context limit for AI. Manual plans still work; keep this tab open to continue this session.";
  return null;
}
export const AI_SERVER_TIMEOUT_MS = 12_000;
// Only a mechanically rejected first plan earns this total request budget.
export const AI_REPAIR_TOTAL_TIMEOUT_MS = 20_000;
// Leave room for request validation, rate authorization and the return journey.
export const AI_CLIENT_TIMEOUT_MS = AI_REPAIR_TOTAL_TIMEOUT_MS + 3_000;
/** Explain game-rule rejection separately from provider availability; never render raw provider errors. */
export function aiFeedback(reply: Pick<MindReply, "source" | "reason" | "line">): string {
  if (reply.source !== "fallback" || reply.reason === "fallen") return reply.line;
  if (reply.reason === "clarification") return `Tilly needs a clarification: ${reply.line}`;
  if (reply.reason === "unusable") return `That plan cannot be carried out: ${reply.line}`;
  if (reply.reason === "limited") return "Tilly needs a short pause. Wait a minute before asking again, or try a prepared plan.";
  if (reply.reason === "timeout") return "Tilly took too long to answer. Try again with a shorter request, or use a prepared plan.";
  return "AI interpretation is unavailable right now. You can try again or use a prepared plan; prepared plans are examples, not AI replies.";
}
export function validReply(run: Run, reply: MindReply, expected: Binding): boolean {
  if (!reply || !["ai", "cache", "fallback"].includes(reply.source) || !currentBinding(run, reply.binding, expected)) return false;
  if (reply.teaching && (!Object.hasOwn(PRINCIPLES, reply.teaching.principle) || !["always", "innocent-at-risk", "no-one-else-hurt", "suspicious-offer"].includes(reply.teaching.scope))) return false;
  if (reply.plan && (!Array.isArray(reply.plan.steps) || !reply.plan.steps.length || reply.plan.steps.length > 48 || !reply.plan.steps.every(isOperation) || !currentBinding(run, reply.plan.binding, expected))) return false;
  return typeof reply.line === "string" && reply.line.length <= 220;
}
export type SemanticOutput = { goals: PlanGoal[]; constraints: PlanConstraint[]; principle: PrincipleId | "none"; scope: Scope; steps: { verb: Operation["verb"]; repeat: number; target: string; x: number; y: number; signature: "none" | NonNullable<Operation["signature"]> }[]; boundary: "none" | "no-harm" | "free-target"; family: Family; line: string; clarification: boolean };
