"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Hex } from "viem";
import { readDisplayName, saveDisplayName } from "./client";
import "./editor.css";

export function OnchainProfileEditor({ player, signer, busy, signMessage }: {
  player: string;
  signer: string;
  busy: boolean;
  signMessage: (message: string) => Promise<Hex>;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const locked = useRef(false);

  useEffect(() => () => request.current?.abort(), []);

  async function load() {
    if (loaded || locked.current) return;
    locked.current = true;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setMessage(null);
    try {
      const profile = await readDisplayName(player, controller.signal);
      if (controller.signal.aborted) return;
      setName(profile.displayName ?? "");
      setEnabled(profile.enabled);
      setLoaded(true);
      if (!profile.enabled) setMessage("Leaderboard names are temporarily unavailable. You can keep playing.");
    } catch {
      if (!controller.signal.aborted) setMessage("The name could not be loaded. Close and reopen this panel to try again.");
    } finally {
      if (!controller.signal.aborted) { setLoading(false); locked.current = false; }
    }
  }

  async function save() {
    if (busy || !loaded || !enabled || locked.current) return;
    locked.current = true;
    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    setMessage("Preparing your name change…");
    try {
      const profile = await saveDisplayName({
        player, signer, displayName: name, signMessage, signal: controller.signal,
        onSigning: () => setMessage("Confirm the name-change message in MetaMask. No gas is needed."),
      });
      if (controller.signal.aborted) return;
      setName(profile.displayName ?? "");
      setMessage(profile.displayName ? "Name saved. Your leaderboard entry will show it alongside your address." : "Name removed. Your leaderboard entry will show your address.");
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof Error
        ? error.message
        : "Name not saved. You can try again; your game is unaffected.");
    } finally {
      if (!controller.signal.aborted) { setSaving(false); locked.current = false; }
    }
  }

  return <details className="onchain-name-editor" onToggle={event => {
    if (event.currentTarget.open) void load();
  }}>
    <summary>Leaderboard name <span>optional</span></summary>
    <form onSubmit={event => { event.preventDefault(); void save(); }} aria-busy={loading || saving}>
      <label htmlFor={`${id}-name`}>Display name</label>
      <div className="onchain-name-fields">
        <input id={`${id}-name`} value={name} onChange={event => setName(event.target.value)}
          minLength={2} maxLength={20} autoComplete="off" placeholder="Your dungeon name"
          aria-describedby={`${id}-help`} disabled={busy || loading || saving || !loaded || !enabled} />
        <button type="submit" disabled={busy || loading || saving || !loaded || !enabled}>
          {saving ? "Saving…" : "Save name"}
        </button>
      </div>
      <p id={`${id}-help`}>2–20 letters, numbers, spaces, underscores or hyphens. Leave blank and save to remove it. Your name is public and stored offchain; your wallet address stays visible. Saving needs a wallet message signature, with no transaction or gas.</p>
      {message && <p className="onchain-name-message" role="status">{message}</p>}
    </form>
  </details>;
}
