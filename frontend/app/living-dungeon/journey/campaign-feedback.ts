import type { Resolution, World } from './engine';
import { kevinThankYouOffer } from './item-agreements';
import { journeyLost } from './combat';

/** Pause intentions only when committed facts change the next decision. */
export function campaignDecisionPause(before: World, result: Resolution): string | null {
  const after = result.world;
  if (!before.campaign || !after.campaign || after.won || journeyLost(after)) return null;
  const learned = after.campaign.knowledge.filter(fact => !before.campaign!.knowledge.some(old => old.fact === fact.fact));
  if (learned.some(fact => fact.fact === 'milo-promise')) return 'Milo told you why he was looking for a way out. Check your next idea, or resume the queue.';
  if (learned.some(fact => fact.fact === 'thud-clasp')) return 'The dated record describes a lever clasp. Check whether you want different equipment before continuing.';
  if (learned.some(fact => fact.fact === 'thud-record')) return 'You read a dated record about Thud. Choose whether it changes your next idea.';
  if (learned.some(fact => fact.fact === 'lift-plan')) return 'The plan shows another possibility below. You can still choose to go home.';
  if (after.room === 1 && !kevinThankYouOffer(before) && kevinThankYouOffer(after)) return 'Kevin has offered a thank-you. Hearing an offer does not accept it; check your next idea.';
  if (after.reports.some(report => report.status === 'sent' && !before.reports.some(old => old.id === report.id && old.status === 'sent'))) return 'A report reached Echo. Check whether you want to change your next idea.';
  return null;
}
