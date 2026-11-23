"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { weeklyRulesVersion, createWeeklyDescentProof, weeklyDescentShareUrl, type WeeklyDescent, type VerifiedWeeklyDescentResult } from "./weekly";
import { loadWeeklyProgress, saveWeeklyBest, weeklyComparison } from "./weekly-progress";
import { recordWeeklyCompletion } from "./weekly-analytics";
import { WeeklyLeaderboard } from "../leaderboard/weekly-leaderboard";
import { PracticeContinuation } from "./practice-continuation";
import { trackChallenge } from "../challenge/analytics";

export function WeeklyResultCard({ verified, incoming = false, onPlay, onchainNetwork = null, best, target }: {
  verified: VerifiedWeeklyDescentResult;
  incoming?: boolean;
  onPlay: () => void;
  onchainNetwork?: string | null;
  best?: number;
  target?: number;
}) {
  const scoreHeadingId = useId();
  const [notice, setNotice] = useState("");
  const [fallback, setFallback] = useState("");
  const [sharing, setSharing] = useState(false);
  const { result, run } = verified;
  const cleared = result.outcome === "cleared";
  const official = result.rulesVersion === weeklyRulesVersion(result.challengeId);
  const continues = cleared && !incoming;

  async function share() {
    if (sharing) return;
    setSharing(true);
    setNotice("");
    setFallback("");
    const url = weeklyDescentShareUrl(window.location.origin, verified);
    const score = result.score.toLocaleString("en-US");
    const text = incoming
      ? `Can you beat ${score} points in Delveworn Weekly Challenge?`
      : `I scored ${score} points in Delveworn Weekly Challenge. Can you beat my run?`;
    const native = typeof navigator.share === "function";
    try {
      if (native) await navigator.share({ title: "Delveworn Weekly Challenge", text, url });
      else await navigator.clipboard.writeText(url);
      setNotice(native ? "Result shared." : "Result link copied.");
      trackChallenge("challenge_shared", result.challengeId, {
        rules_version: result.rulesVersion, channel: native ? "native" : "clipboard", outcome: result.outcome,
      });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setFallback(url);
        setNotice("Select and copy your result link.");
      }
    } finally {
      setSharing(false);
    }
  }

  const actions = <div className="weekly-next">
    {continues && <PracticeContinuation run={run} compact />}
    <div className="descent-result-actions weekly-next-actions" data-keyboard-actions>
      <button className={continues ? undefined : "weekly-primary"} data-keyboard-default={continues ? undefined : "true"} onClick={onPlay}>
        {incoming ? "Try to beat this" : "Try again"}
      </button>
      <button onClick={() => void share()} disabled={sharing}>{sharing ? "Sharing…" : "Share result"}</button>
    </div>
    <p className="weekly-share-notice" role="status">{notice}</p>
    {fallback && <textarea className="weekly-share-link" aria-label="Verified result link" readOnly value={fallback} onFocus={event => event.currentTarget.select()} />}
  </div>;

  return <section className="weekly-result" aria-labelledby={scoreHeadingId}>
    <header className="weekly-score-header">
      <p className="descent-kicker">{incoming ? "FRIEND’S RESULT" : "WEEKLY RESULT"} · {result.challengeId}</p>
      <h2 id={scoreHeadingId}>{result.score.toLocaleString("en-US")} <span>points</span></h2>
      <p className="weekly-outcome">{cleared ? "All 10 rooms cleared" : `Fell in Room ${Math.min(10, result.roomsCleared + 1)}`}</p>
      <p className="weekly-verified">✓ Verified by replay</p>
      {best !== undefined && <p className="weekly-best">{best === result.score ? "Your best this week" : `Your weekly best · ${best.toLocaleString("en-US")}`}</p>}
      {target !== undefined && <p>{weeklyComparison(result.score, target)}</p>}
    </header>
    {!incoming && official
      ? <WeeklyLeaderboard key={verified.runId} challengeId={result.challengeId} proof={verified.proof} resultScore={result.score}>{actions}</WeeklyLeaderboard>
      : <>{!incoming && <p>Standings use this week’s official rules.</p>}{actions}</>}
    <details className="weekly-proof-details"><summary>Run details &amp; scoring</summary>
      <dl className="weekly-run-stats">
        <div><dt>Rooms cleared</dt><dd>{result.roomsCleared} / 10</dd></div>
        <div><dt>HP left</dt><dd>{result.hp}</dd></div>
        <div><dt>Gold</dt><dd>{result.gold}</dd></div>
        <div><dt>Potions left</dt><dd>{result.potions}</dd></div>
      </dl>
      {!cleared && <p>The final hit dealt {run.game.lastMonsterDamage} damage.</p>}
      <p>Rules v{result.rulesVersion} · {result.actionCount} replayed actions. Everyone starts with the same seed and kit.</p>
      <p>Each cleared room earns 10,000 points, with a 5,000 bonus for all ten. Remaining HP earns 20 each, gold 5, potions 100 and equipment levels 250. Each combat turn costs 10 points. Walking and reading are free.</p>
      <p>Replay verifies the moves. Players can share strategies or play under multiple names. No prizes.</p>
    </details>
    {!incoming && <p className="weekly-community"><a href="https://discord.gg/eweKwsaBA" target="_blank" rel="noopener noreferrer">Share your run or suggest an improvement on Discord</a></p>}
    {!incoming && onchainNetwork && <Link href="/onchain">Play on {onchainNetwork} →</Link>}
  </section>;
}

export function WeeklyRunResult({ run, onPlay, onchainNetwork, referral }: {
  run: WeeklyDescent; onPlay: () => void; onchainNetwork: string | null; referral: string | null;
}) {
  const [checked,setChecked]=useState<{revision:number;verified:VerifiedWeeklyDescentResult;best:number;target?:number} | null>(null);
  const [error,setError]=useState(false);
  useEffect(() => {
    let cancelled=false;
    void (async () => {
      const verified=await createWeeklyDescentProof(run);
      const [best,target]=await Promise.all([saveWeeklyBest(() => window.localStorage,verified),loadWeeklyProgress(() => window.localStorage,run.weekly.challengeId,"target",run.weekly.rulesVersion)]);
      if (cancelled) return;
      setChecked({revision:run.revision,verified,best:best.result.score,target:target?.result.score});
      recordWeeklyCompletion(verified.result.challengeId,verified.runId,verified.result.outcome,verified.result.roomsCleared,referral,run.weekly.rulesVersion);
    })().catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled=true; };
  },[run,referral]);
  if (error) return <p role="alert">The result could not be verified. Your saved run is preserved. Reload to retry.</p>;
  if (!checked || checked.revision !== run.revision) return <p role="status">Checking your result…</p>;
  return <WeeklyResultCard verified={checked.verified} onPlay={onPlay} onchainNetwork={onchainNetwork} best={checked.best} target={checked.target} />;
}
