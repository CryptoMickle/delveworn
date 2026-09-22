"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { trackChallenge } from "./challenge/analytics";
import { loadWeeklyDescent } from "./descent/weekly-storage";
import { weeklyDescentIdForDate } from "./descent/weekly";
import { DungeonFieldGuide } from "./dungeon/field-guide";
import { DesktopNavigation } from "./desktop-navigation";
import { GameLogo } from "./game-logo";
import { useGameAudio } from "./use-game-audio";
import styles from "./home.module.css";

type DungeonMode = "weekly" | "practice" | "living-dungeon" | "onchain";

export default function DungeonHome({ onchainNetwork }: { onchainNetwork: string }) {
  const [mode, setMode] = useState<DungeonMode>("weekly");
  const [weeklyResumable, setWeeklyResumable] = useState(false);
  const router = useRouter();
  const audio = useGameAudio();
  const networkBrand = onchainNetwork.split(" ")[0];
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const challengeId = weeklyDescentIdForDate();
      setWeeklyResumable(loadWeeklyDescent(() => window.localStorage, challengeId).status === "restored");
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
    cta: weeklyResumable ? "RESUME WEEKLY RUN" : "PLAY FREE",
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
    intro: "Tell Rook what you want to try. Talk your way past a guard, build with what you find and bring Milo home. Your choices follow you from Gary’s watch room to Echo.",
    points: ["Describe your attempt in your own words. Review the possible consequences before choosing to act.", "Carry your constructions, keep or break your promises, and decide what the dungeon learns about you."],
    facts: ["Four connected rooms", "Rook remembers", "No wallet"],
    resume: "Your free expedition resumes on this device. Earlier expeditions remain available inside.",
    cta: "ENTER THE LIVING DUNGEON",
    note: "Rook needs a connection to consider new ideas. Progress is saved on this device; no transaction or onchain reward.",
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
  const enterDungeon = () => {
    if (mode === "weekly") {
      const challengeId = weeklyDescentIdForDate();
      const resumed = loadWeeklyDescent(() => window.localStorage, challengeId).status === "restored";
      trackChallenge("challenge_home_started", challengeId, { rules_version: 2, resumed });
      router.push(`/challenge/${challengeId}?v=2`);
      return;
    }
    router.push(mode === "living-dungeon" ? "/living-dungeon?entry=home" : `/${mode}`);
  };

  return (
    <main className={styles.home}>
      <DesktopNavigation />
      <button type="button" className={styles.sound} onClick={audio.toggleSound} aria-label={soundLabel} aria-pressed={audio.enabled} disabled={!audio.available} data-keyboard-exclude>
        <span aria-hidden="true">{audio.enabled ? "🔊" : "🔇"}</span>
        {!audio.available ? "UNAVAILABLE" : audio.enabled && audio.paused ? "RESUME" : audio.enabled ? "SOUND ON" : "SOUND OFF"}
      </button>
      <div className={styles.frame}>
        <header className={styles.header} data-keyboard-exclude>
          <GameLogo onHome={() => { setMode("weekly"); window.scrollTo({ top: 0, behavior: "instant" }); }} />
          <h1>Your call. Your way in.</h1>
          <p>Fight the monsters. Face the boss. Live with your choices.</p>
        </header>
        <div data-keyboard-actions>
          <p className={styles.chapter}><span>THE DUNGEON REGISTER</span><span>Choose your way down</span></p>
          <div className={styles.modes} role="group" aria-label="Choose your dungeon">
            {(["weekly", "practice", "living-dungeon", "onchain"] as const).map((value, index) => (
              <button key={value} type="button" className={styles.mode} aria-label={value === "weekly" ? "Weekly Challenge: The First Descent" : value === "practice" ? "Endless Practice" : value === "living-dungeon" ? "The Living Dungeon · Experimental" : `${networkBrand} Onchain`} aria-pressed={mode === value} aria-controls="dungeon-details" data-keyboard-default={value === "weekly" ? "true" : undefined} onClick={() => setMode(value)}>
                <span className={styles.modeNumber} aria-hidden="true">{["I", "II", "III", "IV"][index]}</span>
                <span className={styles.modeLabel}><strong>{value === "weekly" ? "Weekly Challenge" : value === "practice" ? "Endless Practice" : value === "living-dungeon" ? "The Living Dungeon" : `${networkBrand} Onchain`}</strong><small>{value === "weekly" ? "10 rooms · start here" : value === "practice" ? "Keep going · collect relics" : value === "living-dungeon" ? "Experimental" : "Wallet · testnet"}</small></span>
              </button>
            ))}
          </div>
          <section id="dungeon-details" className={styles.details} aria-label="Selected dungeon">
            <div className={styles.art} data-home-art>
              <Image src="/assets/delveworn-tier2-party-hero.webp" alt="Grave Belle, Gary and Meatwall waiting in the dungeon" fill priority unoptimized sizes="(max-width: 800px) 100vw, 560px" />
              <div><span>WELCOME TO DELVEWORN</span><strong>The dungeon has opinions.<br />Now you get one too.</strong></div>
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
                <button type="button" className={styles.enter} onClick={enterDungeon}>
                  {content.cta}<span aria-hidden="true">→</span>
                </button>
                <p className={styles.note}>{content.note}</p>
              </div>
            </div>
          </section>
        </div>
        {(mode === "weekly" || mode === "practice") && <DungeonFieldGuide />}
        <footer className={styles.footer}><span>DELVEWORN · WEEKLY · PRACTICE · LIVING DUNGEON · {onchainNetwork.toUpperCase()}</span><span>Dungeon management accepts no responsibility.</span></footer>
      </div>
    </main>
  );
}
