"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LeaderboardSnapshot } from "./core";

export type WeeklyLeaderboardProps = {
  challengeId: string;
  proof?: string | null;
  resultScore?: number;
  personalBest?: number | null;
  friendScore?: number | null;
  children?: ReactNode;
};

type LeaderboardReply = LeaderboardSnapshot & {
  submission?: {
    status: "inserted" | "improved" | "retained";
    entryId: string;
    score: number;
  };
};

type LeaderboardErrorReply = {
  code?: string;
  message?: string;
  reason?: string;
};

function submissionErrorMessage(reply: LeaderboardErrorReply): string {
  if (reply.message) return reply.message;
  const messages: Record<string, string> = {
    origin: "This score request could not be confirmed as coming from Delveworn. Reload the page and try again.",
    guest_cookie_required: "Allow the guest cookie for this site, then try posting again.",
    archive_read_only: "This week has ended, so its standings are read-only.",
    rate_limit: "Too many score attempts at once. Wait a minute and try again.",
    invalid_proof: "This run could not be verified. Your score was not posted.",
    request_size: "This score proof is too large to submit.",
    invalid_schema: "This score submission could not be read. Reload the page and try again.",
    capacity: "The leaderboard is temporarily full. Your run and share link still work.",
    storage_error: "The leaderboard is temporarily unavailable. Your run and share link still work.",
    disabled_by_config: "The leaderboard is currently unavailable. Your run and share link still work.",
  };
  return messages[reply.code ?? ""]
    ?? messages[reply.reason ?? ""]
    ?? "Leaderboard unavailable. Your run and share link still work.";
}

export function WeeklyLeaderboard({
  challengeId,
  proof = null,
  resultScore,
  personalBest = null,
  friendScore = null,
  children,
}: WeeklyLeaderboardProps) {
  const [board, setBoard] = useState<LeaderboardReply | null>(null);
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [attempt, setAttempt] = useState(0);
  const submitLock = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void fetch(`/api/leaderboard/${encodeURIComponent(challengeId)}`, {
      credentials: "same-origin",
      cache: "no-store",
    }).then(async response => {
      if (!response.ok) throw new Error("unavailable");
      const reply = await response.json() as LeaderboardReply;
      if (!cancelled) {
        setBoard(reply);
        setMessage(null);
      }
    }).catch(() => {
      if (!cancelled) setMessage("Leaderboard unavailable. Your run and share link still work.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [challengeId,attempt]);

  async function submit(): Promise<void> {
    if (!proof || !board || board.archived || submitLock.current) return;
    submitLock.current = true;
    setMessage(null);
    setSubmitting(true);
    try {
      const post = () => fetch(`/api/leaderboard/${encodeURIComponent(challengeId)}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ proof, ...(nickname.trim() ? { nickname } : {}) }),
      });
      let response = await post();
      // A refreshed guest cookie is available on the next same-origin request.
      if (response.status === 428) response = await post();
      const reply = await response.json() as LeaderboardReply & LeaderboardErrorReply;
      if (!response.ok) throw new Error(submissionErrorMessage(reply));
      setBoard(reply);
      setMessage(null);
    } catch (error) {
      setMessage(error instanceof Error && error.message !== "unavailable"
        ? error.message
        : "Leaderboard unavailable. Your run and share link still work.");
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  const ownRow = board?.rows.find(row => row.own);
  const standingCoversRun = resultScore !== undefined && ownRow && ownRow.result.score >= resultScore;
  const ranked = Boolean(proof && ownRow && (standingCoversRun || board?.submission));
  const standings = <>
    {(personalBest !== null || friendScore !== null) && <dl className="weekly-leaderboard-comparison">
      {personalBest !== null && <div><dt>Personal best</dt><dd>{personalBest.toLocaleString()}</dd></div>}
      {friendScore !== null && <div><dt>Shared score</dt><dd>{friendScore.toLocaleString()}</dd></div>}
    </dl>}

    {!loading && board && board.rows.length === 0 && <p>{board.archived
      ? "No verified scores were posted for this challenge."
      : "No verified scores yet. The board is open."}</p>}
    {board && board.rows.length > 0 && <div className="weekly-leaderboard-table-wrap">
      <table>
        <thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Score</th><th scope="col">Rooms</th></tr></thead>
        <tbody>{board.rows.map(row => <tr key={row.entryId} data-own={row.own || undefined}>
          <td>#{row.position}</td>
          <th scope="row">{row.nickname ?? (row.nicknameHidden ? "Name hidden" : "Guest")}{row.own ? " (you)" : ""}</th>
          <td>{row.result.score.toLocaleString("en-US")}</td>
          <td>{row.result.roomsCleared}/10</td>
        </tr>)}</tbody>
      </table>
      {!proof && <p>{board.totalEntries.toLocaleString()} ranked {board.totalEntries === 1 ? "player" : "players"}</p>}
    </div>}
  </>;
  return <section className={proof ? "weekly-leaderboard weekly-score-entry" : "weekly-leaderboard"} aria-label="Weekly leaderboard">
    {!proof && <h2>The First Descent leaderboard</h2>}
    {board?.developmentOnly && <p className="descent-subtle">Local test board</p>}
    {board?.archived && <p>Final standings · This week is closed.</p>}
    {proof && board && !board.archived && !ranked && <form className="weekly-leaderboard-submit" data-keyboard-actions onSubmit={event => { event.preventDefault(); void submit(); }}>
      <button type="submit" className="weekly-post-score" disabled={submitting}>{submitting ? "Posting score…" : "Post my score"}</button>
      <details><summary>{nickname.trim() ? `Posting as ${nickname.trim()}` : "Post as guest · add a nickname"}</summary>
        <label>Public nickname (optional)<input value={nickname} onChange={event => setNickname(event.target.value)} maxLength={20} autoComplete="nickname" placeholder="Guest" /></label>
      </details>
    </form>}
    {ranked && ownRow && <div className="weekly-placement" role="status">
      <strong className="weekly-rank">#{ownRow.position}</strong>
      <div><b>{board?.archived ? "Final rank" : "Weekly rank"}</b>
        <p>{resultScore !== undefined && ownRow.result.score > resultScore
          ? `Earlier best · ${ownRow.result.score.toLocaleString("en-US")} points`
          : `On the board as ${ownRow.nickname ?? (ownRow.nicknameHidden ? "Name hidden" : "Guest")}`}</p>
      </div>
    </div>}
    {message && <p role="status">{message}</p>}
    {loading && <p role="status">Loading standings…</p>}
    {!loading && !board && <button type="button" onClick={() => { setLoading(true); setMessage(null); setAttempt(value => value + 1); }}>Retry leaderboard</button>}
    {children}
    {proof && board ? <details className="weekly-board-details">
      <summary>Weekly standings <span>· {board.totalEntries} {board.totalEntries === 1 ? "player" : "players"}</span></summary>
      {standings}
    </details> : standings}
  </section>;
}
