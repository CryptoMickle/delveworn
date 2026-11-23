"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { trackChallenge } from "./challenge/analytics";
import { loadWeeklyDescent } from "./descent/weekly-storage";
import { isWeeklyDescentComplete, weeklyDescentIdForDate, weeklyRulesVersion } from "./descent/weekly";
import { DungeonFieldGuide } from "./dungeon/field-guide";
import { DesktopNavigation } from "./desktop-navigation";
import { GameLogo } from "./game-logo";
import { useGameAudio } from "./use-game-audio";
import { useSavedJourneys } from "./living-dungeon/journey/use-saved-journeys";
import { journeyEntry } from "./living-dungeon/journey/saved-journeys";
import styles from "./home.module.css";

type DungeonMode = "weekly" | "practice" | "living-dungeon" | "onchain";

function ModeSigil({ mode }: { mode: DungeonMode }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {mode === "weekly" ? <><path d="M19 4h9v9L13 28l-9-9L19 4Z" /><path d="m7 16 9 9M11 21l-7 7M19 13l5-5" /></>
      : mode === "practice" ? <><path d="M16 16c-4-8-12-8-12 0s8 8 12 0 12-8 12 0-8 8-12 0Z" /><path d="m14 3 2 3 2-3M14 29l2-3 2 3" /></>
      : mode === "living-dungeon" ? <><path d="M16 8c-3-3-7-4-12-3v21c5-1 9 0 12 3 3-3 7-4 12-3V5c-5-1-9 0-12 3Z" /><path d="M16 8v21M8 11l4 1M8 16l4 1M20 12l4-1M20 17l4-1" /></>
      : <><path d="m16 3 12 7v13l-12 7-12-7V10L16 3Z" /><path d="m4 10 12 7 12-7M16 17v13M10 6l12 7" /></>}
  </svg>;
}

function weeklyEntryState(challengeId: string) {
  const saved = loadWeeklyDescent(() => window.localStorage, challengeId);
  if (saved.status !== "restored") return "new";
  return isWeeklyDescentComplete(saved.run) ? "result" : "active";
}

export default function DungeonHome({ onchainNetwork, showOnchain = true }: { onchainNetwork: string; showOnchain?: boolean }) {
  const [mode, setMode] = useState<DungeonMode>("weekly");
  const [weeklyEntry, setWeeklyEntry] = useState<ReturnType<typeof weeklyEntryState>>("new");
  const livingSaves = useSavedJourneys();
  const livingEntry = journeyEntry(livingSaves);
  const audio = useGameAudio();
  const networkBrand = onchainNetwork.split(" ")[0];
  const modes: DungeonMode[] = showOnchain ? ["weekly", "practice", "living-dungeon", "onchain"] : ["weekly", "practice", "living-dungeon"];
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const challengeId = weeklyDescentIdForDate();
      setWeeklyEntry(weeklyEntryState(challengeId));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const content = mode === "weekly" ? {
    eyebrow: "WEEKLY CHALLENGE · NO WALLET NEEDED",
    title: "The First Descent starts here.",
    intro: "Take on this week’s fixed 10-room descent. Everyone faces the same dungeon, while your decisions determine how the story ends.",
    points: ["Defeat the Room 10 boss and choose your relic to finish the challenge.", "Keep going in Endless Practice: carry your kit and relic into Room 11."],
    facts: ["No wallet", "10 rooms", "Replay verified"],
    resume: "Your run for this week resumes on this browser when available.",
    cta: weeklyEntry === "result" ? "VIEW WEEKLY RESULT" : weeklyEntry === "active" ? "RESUME WEEKLY RUN" : "PLAY FREE",
    note: "Local deterministic play. No transaction, token, NFT or onchain reward.",
  } : mode === "practice" ? {
    eyebrow: "ENDLESS PRACTICE · NO WALLET NEEDED",
    title: "Find your feet. Then keep going.",
    intro: "Fight monsters, upgrade your equipment and collect boss relics. Learn the dungeon at your own pace and see how deep you can go.",
    points: ["Four enemy tiers across the first 40 rooms. Every tenth room brings a stronger boss.", "Collect 15 different relics with benefits and trade-offs. Equip one at a time."],
    facts: ["No wallet", "4 enemy tiers", "15 relics"],
    resume: "A saved local run will resume when you enter Endless Practice.",
    cta: "PLAY / RESUME LOCAL",
    note: "Local simulation. Progress is saved in this browser when available. No transactions or onchain rewards.",
  } : mode === "living-dungeon" ? {
    eyebrow: "THE LIVING DUNGEON · EXPERIMENTAL",
    title: "Your idea. A dungeon that answers.",
    intro: "Tell Tilly what you want to try. Talk your way past a guard, build with what you find and bring Milo home. Your choices follow you from one room to the next.",
    points: ["Write or speak your own attempt. Sending starts the action; Tilly asks if she needs a detail. Watch the result in the room.", "Carry your constructions, keep or break your promises, and decide what the dungeon learns about you."],
    facts: ["Your own solutions", "Tilly remembers", "No wallet"],
    resume: livingEntry.note,
    cta: livingEntry.label,
    note: "Tilly needs a connection to consider new ideas. Progress is saved on this device; no transaction or onchain reward.",
  } : {
    eyebrow: `WALLET · ${onchainNetwork.toUpperCase()}`,
    title: "Enter the dungeon onchain.",
    intro: `Play classic Delveworn on ${onchainNetwork}. Your wallet authorizes your actions, and the contract keeps your progress.`,
    points: ["Connect your wallet and review the network before starting.", "Return with the same wallet to continue your onchain player."],
    facts: [onchainNetwork, "Wallet required", "Onchain progress"],
    resume: "Wallet connection comes next. Choosing a mode sends no transaction.",
    cta: "CONTINUE TO WALLET",
    note: "Testnet play. Actions require wallet authorization and network confirmation.",
  };
  const soundLabel = !audio.available ? "Sound unavailable" : audio.enabled && audio.paused ? "Resume sound" : audio.enabled ? "Mute sound" : "Enable sound";
  const entryHref = mode === "weekly" ? "/challenge" : mode === "living-dungeon" ? livingEntry.href : `/${mode}`;
  const trackWeeklyEntry = () => {
    if (mode !== "weekly") return;
    const challengeId = weeklyDescentIdForDate();
    trackChallenge("challenge_home_started", challengeId, {
      rules_version: weeklyRulesVersion(challengeId),
      resumed: weeklyEntryState(challengeId) === "active",
    });
  };

  return (
    <main className={styles.home} data-home-mode={mode}>
      <div className={styles.atmosphere} aria-hidden="true" />
      <DesktopNavigation />
      <button type="button" className={styles.sound} onClick={audio.toggleSound} disabled={!audio.available} data-keyboard-exclude>
        <span aria-hidden="true">{audio.enabled ? "🔊" : "🔇"}</span>
        {soundLabel}
      </button>
      <div className={styles.frame}>
        <header className={styles.header} data-keyboard-exclude>
          <GameLogo className={styles.logo} onHome={() => { setMode("weekly"); window.scrollTo({ top: 0, behavior: "instant" }); }} />
          <div className={styles.headerText}><h1>Your call. Your way in.</h1>
          <p>Fight the monsters. Face the boss. Live with your choices.</p></div>
        </header>
        <div data-keyboard-actions>
          <p className={styles.chapter}><span>THE DUNGEON REGISTER</span><span>Choose your way down</span></p>
          <div className={styles.modes} data-mode-count={modes.length} role="group" aria-label="Choose your dungeon">
            {modes.map((value, index) => (
              <button key={value} type="button" className={styles.mode} aria-label={value === "weekly" ? "Weekly Challenge: The First Descent" : value === "practice" ? "Endless Practice" : value === "living-dungeon" ? "The Living Dungeon · Experimental" : `${networkBrand} Onchain`} aria-pressed={mode === value} aria-describedby={`home-mode-${value}`} aria-controls="dungeon-details" data-keyboard-default={value === "weekly" ? "true" : undefined} onClick={() => setMode(value)}>
                <span className={styles.sigil}><ModeSigil mode={value} /></span>
                <span className={styles.modeNumber} aria-hidden="true">{["I", "II", "III", "IV"][index]}</span>
                <span className={styles.modeLabel}><strong>{value === "weekly" ? "Weekly Challenge" : value === "practice" ? "Endless Practice" : value === "living-dungeon" ? "The Living Dungeon" : `${networkBrand} Onchain`}</strong><small id={`home-mode-${value}`} aria-hidden="true">{value === "weekly" ? "10 rooms · start here" : value === "practice" ? "Keep going · collect relics" : value === "living-dungeon" ? "Experimental" : "Wallet · testnet"}</small></span>
              </button>
            ))}
          </div>
          <section id="dungeon-details" className={styles.details} aria-label="Selected dungeon">
            <div className={styles.art} data-home-art>
              <Image src="/assets/delveworn-tier2-party-hero.webp" alt="Grave Belle, Gary and Meatwall waiting in the dungeon" fill loading="eager" fetchPriority="high" sizes="(max-width: 800px) calc(100vw - 24px), (max-width: 1280px) 76vw, 928px" />
              <div className={styles.embers} aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
              <div className={styles.artCaption}><span>WELCOME TO DELVEWORN</span><strong>The dungeon has opinions.<br />Now you get one too.</strong></div>
            </div>
            <div className={styles.copy} data-home-copy>
              <div className={styles.explanation} aria-live="polite" aria-atomic="true">
                <p className={styles.eyebrow}>{content.eyebrow}</p>
                <h2>{content.title}</h2>
                <p className={styles.intro}>{content.intro}</p>
                <ul>{content.points.map(point => <li key={point}>{point}</li>)}</ul>
              </div>
              <div className={styles.formatSlot}>
                <div className={styles.facts}>{content.facts.map(fact => <span key={fact}>{fact}</span>)}</div>
              </div>
              <div className={styles.entry}>
                <p className={styles.resume}>{content.resume}</p>
                <Link href={entryHref} className={styles.enter} prefetch={false} onNavigate={trackWeeklyEntry}>
                  <span className={styles.enterLabel}><span className={styles.enterIcon} aria-hidden="true">◆</span>{content.cta}</span><span className={styles.enterArrow} aria-hidden="true">↗</span>
                </Link>
                <p className={styles.note}>{content.note}</p>
                {mode === "living-dungeon" && <div className={styles.journeyLinks}>
                  <Link className={styles.practiceLink} href="/living-dungeon/journeys">Saved games →</Link>
                </div>}
              </div>
            </div>
          </section>
        </div>
        {(mode === "weekly" || mode === "practice") && <DungeonFieldGuide />}
        <noscript>
          <nav className={styles.communityLinks} aria-label="Game modes">
            <a href="/practice">Endless Practice</a>
            <a href="/living-dungeon">The Living Dungeon</a>
            {showOnchain && <a href="/onchain">{networkBrand} Onchain</a>}
          </nav>
        </noscript>
        <footer className={styles.footer}>
          <div className={styles.footerNotes}><span>DELVEWORN · WEEKLY · PRACTICE · LIVING DUNGEON{showOnchain ? ` · ${onchainNetwork.toUpperCase()}` : ""}</span><span>Dungeon management accepts no responsibility.</span></div>
          <nav className={styles.communityLinks} aria-label="Delveworn community">
            <a href="https://discord.gg/eweKwsaBA" target="_blank" rel="noopener noreferrer">Join the Discord</a>
            <a href="https://x.com/Delveworn" target="_blank" rel="noopener noreferrer">Follow on X</a>
          </nav>
        </footer>
      </div>
    </main>
  );
}
