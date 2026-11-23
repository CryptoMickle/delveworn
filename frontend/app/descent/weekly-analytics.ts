"use client";

import { weeklyRulesVersion } from "./weekly";
import { registerChallengeCompletion, registerChallengeStart, trackChallenge } from "../challenge/analytics";

export function recordWeeklyStart(id: string,version = weeklyRulesVersion(id)) {
  try {
    const registered = registerChallengeStart(window.localStorage,id,`v${version}`);
    if (registered.uniqueStart) trackChallenge("challenge_started",id,{rules_version:version});
    if (registered.returnVisit) trackChallenge("challenge_return_visit",id,{rules_version:version});
  } catch { /* Optional measurement never gates a run. */ }
}

export function recordWeeklyCompletion(id: string, runId: string, outcome: string, rooms: number, referral: string | null,version = weeklyRulesVersion(id)) {
  try {
    if (registerChallengeCompletion(window.localStorage,id,runId,`v${version}`)) {
      trackChallenge("challenge_completed",id,{rules_version:version,outcome,rooms});
      if (referral) trackChallenge("challenge_referral_completed",id,{rules_version:version,outcome,rooms});
    }
  } catch { /* Storage may be blocked; the result still belongs to the player. */ }
}

export function recordWeeklyPracticeContinuation(id: string,version = weeklyRulesVersion(id)) {
  try {
    trackChallenge("challenge_practice_continued",id,{rules_version:version});
  } catch { /* Optional measurement never gates the Practice import. */ }
}
