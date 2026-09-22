import { COMPONENTS, THEORY_COPY } from "./catalogue";
import { reportsStart } from "./campaign";
import { witnessName } from "./identities";
import { inferHypotheses } from "./knowledge";
import { composeBoss, entity } from "./world";
import type { Run } from "./types";

/** A read-only public evidence view. Never derive the dungeon's knowledge from Tilly's lessons. */
export function reportingStatus(run: Run) {
  const publicIds = new Set(run.facts.filter(f => !f.private).map(f => f.id));
  const observations = run.observations.filter(o => publicIds.has(o.factId));
  const publicObservations = new Set(observations.map(o => o.id));
  const reports = run.reports.filter(r => r.observations.some(id => publicObservations.has(id)));
  const delivered = reports.filter(r => r.delivered !== null && !r.intercepted);
  const currentDelivered = delivered.filter(r => r.room === run.room.index);
  const routeOpen = !!entity(run.room, "relay")?.active;
  const witnesses = run.room.entities.filter(e => ["guardian", "observer", "echo"].includes(e.role)).flatMap(w => {
    const holder = `${run.room.index}:${w.id}`;
    const seen = observations.filter(o => o.observer === holder && o.room === run.room.index);
    if (!seen.length) return [];
    const sent = currentDelivered.filter(r => r.originator === holder);
    const pending = reports.filter(r => r.room === run.room.index && r.originator === holder && r.delivered === null && !r.intercepted);
    const received = new Set(sent.flatMap(r => r.observations));
    const unseenByDungeon = seen.filter(o => !received.has(o.id));
    const canReport = w.active && w.hp > 0 && routeOpen;
    const status = !unseenByDungeon.length ? "Delivered" : !routeOpen ? "Route closed" : !w.active || w.hp <= 0 ? "Witness defeated" : pending.length ? "Report on its way" : w.intent === "report" ? "Preparing a report" : "Seen, not sent";
    const delay = canReport && unseenByDungeon.length && w.intent === "report" ? Math.max(w.distracted, run.room.reportDelay - run.room.turn, 0) : 0;
    return [{ id: w.id, name: witnessName(run, run.room.index, w.id), status, observations: seen.length, unreceived: unseenByDungeon.length, pending: canReport ? pending.length : 0, leavesReport: ["guardian", "observer"].includes(w.role), delivered: sent.length, delay }];
  });
  const pending = witnesses.reduce((sum, w) => sum + w.pending, 0);
  const unreceived = witnesses.reduce((sum, w) => sum + w.unreceived, 0);
  const preparing = witnesses.some(w => w.status === "Preparing a report");
  const title = !routeOpen ? "Report route closed" : pending ? "Report on its way" : preparing ? "A witness is preparing to report" : unreceived ? "Seen, not delivered" : currentDelivered.length ? "Report delivered" : "Nothing to report yet";
  const theories = inferHypotheses({ reports: delivered, tick: run.tick });
  const possible = composeBoss(theories);
  const evidence = theories.map(t => ({ claim: t.claim, story: THEORY_COPY[t.claim], rooms: t.rooms.map(r => r + 1), reports: t.sources.length, possibleDefence: possible.find(c => c.theory === t.claim)?.id ?? null }));
  const defences = run.room.components.map(c => ({ name: COMPONENTS[c.id].name, rooms: [...new Set(delivered.filter(r => c.sources.includes(r.id)).map(r => r.room + 1))] }));
  return { visible: run.room.index >= reportsStart(run) || witnesses.length > 0 || delivered.length > 0, routeOpen, title, witnesses, pending, unreceived, currentDelivered: currentDelivered.length, delivered: delivered.length, evidence, defences, exitMayReport: routeOpen && run.room.index >= reportsStart(run) && witnesses.some(w => w.leavesReport && w.unreceived && !["Witness defeated", "Delivered"].includes(w.status)) };
}
