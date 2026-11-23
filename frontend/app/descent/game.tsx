"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { campPrices, combatRelicSummary, incomingRange, supplyPrices, type ShopAction } from "../practice/engine";
import { collectedLootSummary, describePracticeAction, practiceLoot, type PracticeFeedback } from "../practice/feedback";
import { cryptoRandomInt } from "../practice/random";
import { getRelicDefinition } from "../relics";
import { useGameAudio } from "../use-game-audio";
import { GameLogo } from "../game-logo";
import { GameHud } from "../game-ui";
import { DungeonScene, ENEMY_ART, type SceneCue } from "../dungeon/scene";
import { ROOMS, createDescent, enemyIntent, phase, roomNumber, transition, type Descent } from "./model";
import { DESCENT_SAVE_KEY, loadDescent, saveDescent } from "./storage";
import { exclusiveSave } from "./save-lock";
import { DescentCombatPanel, DescentEnemyStatus } from "./combat-panel";
import { COMBAT_CUE_DURATION_MS, descentActionCooldown } from "./action-timing";
import { useRoomSidebar } from "../dungeon/use-room-sidebar";
import { MonsterReveal } from "./monster-reveal";
import { ShopKeeper, ShopVitals } from "../dungeon/shop-vitals";
import { InventoryPotions } from "../dungeon/inventory-potions";
import { RoomParchments } from "../dungeon/room-parchments";
import { getMonsterLogPersona } from "../practice/log-copy";
import { DesktopNavigation } from "../desktop-navigation";
import { awaitingWeeklyLoan, WEEKLY_LOANS, type WeeklyAction, createWeeklyDescent, transitionWeeklyDescent, type WeeklyDescent, type WeeklyDescentDefinition } from "./weekly";
import { loadWeeklyDescent, saveWeeklyDescent, weeklyDescentSaveKey } from "./weekly-storage";
import { PracticeContinuation } from "./practice-continuation";
import { WeeklyRunResult } from "./weekly-result";
import { recordWeeklyStart } from "./weekly-analytics";
import { trackChallenge } from "../challenge/analytics";
import "./game.css";
import "./combat-panel.css";
import "./monster-reveal.css";
import "../dungeon/scene.css";
import "../dungeon/room-parchments.css";
import "./weekly.css";

const storage = () => window.localStorage;
const range = ([min,max]: [number,number]) => min === max ? String(min) : `${min}–${max}`;
export default function DescentGame({ weeklyDefinition, referral = null, onchainNetwork = null, friendScore }: {
  weeklyDefinition?: WeeklyDescentDefinition;
  referral?: string | null;
  friendScore?: number;
  onchainNetwork?: string | null;
}) {
  const weeklyId = weeklyDefinition?.id;
  const version = weeklyDefinition?.rulesVersion;
  const saveKey = weeklyId ? weeklyDescentSaveKey(weeklyId,version) : DESCENT_SAVE_KEY;
  const sidebarControls = useRoomSidebar();
  const [run,setRun] = useState<Descent | null>(null);
  const current = useRef<Descent | null>(null);
  const [loaded,setLoaded] = useState(false);
  const [saveNotice,setSaveNotice] = useState("");
  const [invalidSave,setInvalidSave] = useState(false);
  const [saveBlocked,setSaveBlocked] = useState(false);
  const sessionOnly = useRef(false);
  const [busy,setBusy] = useState(false), lock = useRef(false);
  const [cue,setCue] = useState<SceneCue>(null);
  const [feedback,setFeedback] = useState<PracticeFeedback | null>(null);
  const [runtimeError,setRuntimeError] = useState<Error | null>(null);
  const [confirmRestart,setConfirmRestart] = useState(false);
  const [legacySaveAvailable,setLegacySaveAvailable] = useState(false);
  const [shopOpen,setShopOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousPhase = useRef<ReturnType<typeof phase> | "loan" | null>(null), actionFocusPending = useRef(false);
  const sceneArea = useRef<HTMLDivElement>(null), shopDialog = useRef<HTMLDialogElement>(null), logDialog = useRef<HTMLDialogElement>(null);
  const p = run ? phase(run) : null;
  const loanDue = Boolean(weeklyDefinition && run && awaitingWeeklyLoan(run as WeeklyDescent));
  const focusPhase = loanDue ? "loan" : p;
  const merchantRoom = run ? roomNumber(run) : 0;
  const hasMerchant=Boolean(run && (p === "loot" || p === "recovery") && (merchantRoom === 5 || merchantRoom === 9));
  const audio = useGameAudio({ bossActive: p === "combat" && run?.game.monsterType === 3, encounter: p === "combat" && run ? ENEMY_ART[run.game.monsterType].name : undefined, encounterKey: run ? roomNumber(run) : undefined });

  useEffect(() => {
    const read = () => weeklyId ? loadWeeklyDescent(storage,weeklyId,version) : loadDescent(storage);
    const restore = () => {
      const result = read();
      if (result.status === "restored") { current.current = result.run; setRun(result.run); setInvalidSave(false); setSaveBlocked(false); }
      if (result.status === "invalid") { setInvalidSave(true); setSaveNotice("This saved descent cannot be read. It is preserved until you choose to replace it."); }
      if (result.status === "legacy") { setInvalidSave(false); setSaveNotice("Your earlier First Descent save is preserved. Start a new run when you are ready to use the restored rules."); }
      if (result.status === "unavailable") { sessionOnly.current = true; setSaveNotice("Saving is unavailable. You can play, but this run will end when you leave."); }
      if (weeklyId) {
        setLegacySaveAvailable(loadDescent(storage).status === "restored");
        if (result.status === "restored" && !["lost","won"].includes(phase(result.run))) trackChallenge("challenge_resumed",weeklyId,{rules_version:version ?? 2});
      }
      setLoaded(true);
    };
    restore();
    const changed = (event: StorageEvent) => {
      if ((event.key !== saveKey && event.key !== null) || sessionOnly.current) return;
      if (timer.current) clearTimeout(timer.current);
      lock.current = false; setBusy(false); setCue(null);
      const result = read();
      if (result.status === "restored") { current.current=result.run; setRun(result.run); setInvalidSave(false); setSaveNotice("Updated to the run saved in your other tab."); setSaveBlocked(false); }
      else { setSaveNotice("The save changed in another tab. Reload before continuing."); setSaveBlocked(true); setBusy(true); lock.current=true; }
    };
    window.addEventListener("storage",changed);
    return () => { if (timer.current) clearTimeout(timer.current); window.removeEventListener("storage",changed); };
  },[weeklyId,saveKey,version]);

  useEffect(() => {
    const dialog=shopDialog.current;
    if (!dialog) return;
    if (shopOpen && !dialog.open) dialog.showModal();
    if (!shopOpen && dialog.open) dialog.close();
  },[shopOpen,run]);
  useEffect(() => {
    if (!run || !p) return;
    if (previousPhase.current !== focusPhase) {
      previousPhase.current=focusPhase;
      actionFocusPending.current=(p === "loot" && Boolean(weeklyId)) || ["explore","combat","recovery","reward","won","lost"].includes(p);
    }
    if (!actionFocusPending.current || busy || !window.matchMedia("(pointer: fine)").matches) return;
    const root=sceneArea.current?.closest("main");
    const next=[...(root?.querySelectorAll<HTMLElement>('[data-keyboard-actions] [data-keyboard-default="true"]:not(:disabled)') ?? [])]
      .find(element => element.getClientRects().length > 0 && window.getComputedStyle(element).visibility !== "hidden");
    if (!next) return;
    next.focus({preventScroll:true});
    actionFocusPending.current=false;
  },[run,p,focusPhase,busy,weeklyId]);

  async function start(replace = false) {
    if (lock.current) return;
    lock.current = true;
    let next: Descent;
    try {
      const seed=weeklyDefinition?.seed ?? cryptoRandomInt(0x1_0000_0000);
      const id=globalThis.crypto.randomUUID?.() ?? `descent-${seed.toString(36)}-${cryptoRandomInt(0x1_0000_0000).toString(36)}`;
      next = weeklyDefinition ? createWeeklyDescent(weeklyDefinition,id) : createDescent(seed,id);
    } catch { setSaveNotice("This browser could not create a random run. Try reloading the page."); lock.current=false; return; }
    audio.playAction("click");
    const write = () => sessionOnly.current ? "unavailable" : weeklyDefinition
      ? saveWeeklyDescent(storage,next as WeeklyDescent,current.current as WeeklyDescent | null,replace)
      : saveDescent(storage,next,current.current,replace);
    const saved = await exclusiveSave(write,undefined,saveKey);
    if (saved === "busy") { setSaveNotice("Another tab is saving. Try starting again."); setSaveBlocked(false); lock.current=false; return; }
    if (saved === "conflict") { setSaveNotice("A newer run exists. Reload to resume it before starting another."); setSaveBlocked(true); lock.current=false; return; }
    setSaveBlocked(false);
    if (saved === "unavailable") { sessionOnly.current=true; setSaveNotice("Saving is unavailable. This run lasts for this visit only."); }
    else setSaveNotice("");
    const retry = replace || (current.current !== null && ["lost","won"].includes(phase(current.current)));
    current.current = next; setRun(next); setInvalidSave(false); setConfirmRestart(false); setFeedback(null); setCue(null); lock.current=false;
    if (weeklyId) {
      recordWeeklyStart(weeklyId,version);
      if (retry) trackChallenge("challenge_retry",weeklyId,{rules_version:version ?? 2});
    }
    requestAnimationFrame(() => sceneArea.current?.querySelector<SVGSVGElement>("svg[tabindex]")?.focus({preventScroll:true}));
  }

  async function act(action: WeeklyAction) {
    const before = current.current;
    if (!before || lock.current) return;
    if (timer.current) { clearTimeout(timer.current); timer.current=null; }
    lock.current=true; setBusy(true);
    try {
    const next = weeklyDefinition ? transitionWeeklyDescent(before as WeeklyDescent,action) : action === "borrow-edge" || action === "borrow-shell" ? before : transition(before,action,before.revision);
    if (next === before) { lock.current=false; setBusy(false); return; }
    const combatAction = action === "attack" || action === "storm" || (action === "potion" && phase(before) === "combat");
    const playerAction = combatAction || action === "potion";
    // Unlock/acknowledge in the actual gesture, before waiting on a save lock.
    // Door/approach timers already received their gesture at the floor control.
    if (playerAction) audio.playAction(action);
    else if (action !== "engage" && action !== "enter") audio.playAction("click");
    const write = () => sessionOnly.current ? "unavailable" : weeklyDefinition
      ? saveWeeklyDescent(storage,next as WeeklyDescent,before as WeeklyDescent)
      : saveDescent(storage,next,before);
    const saved = await exclusiveSave(write,undefined,saveKey);
    if (saved === "busy") { setSaveNotice("Another tab is saving. Try that action again."); setSaveBlocked(false); lock.current=false; setBusy(false); return; }
    if (saved === "conflict") { setSaveNotice("A newer or unreadable save was found. Reload to continue safely."); setSaveBlocked(true); setBusy(true); return; }
    setSaveBlocked(false);
    if (saved === "unavailable") { sessionOnly.current=true; setSaveNotice("Saving is unavailable. This run lasts for this visit only."); }
    else setSaveNotice("");
    current.current=next; setRun(next);
    if (combatAction) {
      setCue(next.game.relicReviveUsed && !before.game.relicReviveUsed ? "revive" : next.game.lastCritical ? "critical" : action);
      setFeedback(next.pendingLoot
        ? {title:`${action === "storm" ? "Storm" : next.game.lastCritical ? "Critical attack" : "Attack"} · ${next.game.lastPlayerDamage} damage`,detail:weeklyId ? `Room ${next.game.roomsCleared} cleared. ${next.game.roomsCleared === 1 ? "You can heal safely before the next fight." : next.game.roomsCleared === 5 || next.game.roomsCleared === 9 ? "Kevin is here until you leave." : "Choose what to take with you."}` : `Room ${next.game.roomsCleared} cleared. Tap the loot to collect it, or tap the door to leave it.${next.game.hp !== before.game.hp ? ` HP ${before.game.hp} → ${next.game.hp}.` : ""}`,tone:"good"}
        : describePracticeAction(before.game,next.game,action));
      if (!next.game.active) audio.playOutcome("death");
      else if (next.game.lastPlayerDamage > 0) audio.playOutcome(next.game.lastCritical ? "critical" : "hit");
    } else {
      setCue(null);
      if (action === "enter") setFeedback(null);
      else if (action === "borrow-edge" || action === "borrow-shell") {
        setFeedback({title:`${getRelicDefinition(next.game.equippedRelic).name} equipped.`,detail:"Your loan lasts until the boss falls.",tone:"good"});
        audio.playOutcome("relic");
      }
      else if (action === "engage") setFeedback({title:"Your turn.",detail:"A killing blow prevents the enemy's reply.",tone:"neutral"});
      else if (action === "skip-loot") setFeedback({title:"Loot left behind.",detail:phase(next) === "reward" ? "The floor supplies were not added. Choose what to do with your boss relic." : "The floor reward was not added. Heal, visit Kevin, or walk to the next room.",tone:"neutral"});
      else if (action === "collect" && before.pendingLoot) setFeedback({title:"Loot collected.",detail:collectedLootSummary(before.pendingLoot,next.game),tone:"good"});
      else setFeedback(describePracticeAction(before.game,next.game,action === "potion" ? "potion" : action === "claim" || action === "claim-equip" ? "relic" : "shop"));
      if (action === "collect") audio.playOutcome(next.game.roomsCleared === 10 ? "victory" : "loot");
      if (action === "claim" || action === "claim-equip") audio.playOutcome("relic");
    }
    const cooldown=descentActionCooldown(combatAction,window.matchMedia("(pointer: coarse)").matches);
    if (cooldown === 0) {
      // The confirmed save is already complete. Release desktop input now,
      // while leaving the short visual cue alive independently.
      lock.current=false; setBusy(false);
      timer.current=setTimeout(() => { setCue(null); timer.current=null; },COMBAT_CUE_DURATION_MS);
    } else {
      timer.current=setTimeout(() => { lock.current=false; setBusy(false); setCue(null); timer.current=null; },cooldown);
    }
    } catch (error) {
      // Route error boundaries do not catch rejected event-handler promises.
      // Surface the failure on render; resuming reads the last committed save
      // instead of automatically replaying an action or crediting loot twice.
      lock.current=false; setBusy(false);
      setRuntimeError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  const soundLabel = !audio.available ? "Sound unavailable" : audio.paused && audio.enabled ? "Resume sound" : audio.enabled ? "Mute sound" : "Enable sound";
  if (runtimeError) throw runtimeError;
  const header = <header className="descent-header"><DesktopNavigation /><GameLogo /><span className={`descent-edition ${weeklyId ? "weekly-edition" : ""}`}>{weeklyId ? "WEEKLY CHALLENGE: THE FIRST DESCENT" : "THE FIRST DESCENT"}</span><button onClick={audio.toggleSound} disabled={!audio.available} aria-label={soundLabel} aria-pressed={audio.enabled}>{audio.enabled ? "♫" : "♪"} <span>{audio.paused && audio.enabled ? "Resume" : audio.enabled ? "Sound on" : "Sound off"}</span></button></header>;
  if (!loaded) return <main className="descent-shell">{header}<p className="descent-loading" role="status">Opening the dungeon…</p></main>;
  if (!run || confirmRestart) return <main className="descent-shell" data-challenge-id={weeklyId}>{header}<section className="descent-entrance">
    <div className="descent-entrance-intro"><p className="descent-kicker">{weeklyId ? `${weeklyId} · WEEKLY CHALLENGE` : "TEN ROOMS · NO WALLET NEEDED"}</p><h1>Management<br />is expecting you.</h1><p>{weeklyId ? "Attack for steady damage or risk a Storm. In combat, drinking a potion draws a half-strength reply. Between fights, you can heal safely." : "Walk into the dungeon. Attack for a reliable hit, risk a Storm, or use a potion when you need it."}</p></div>
    {(saveNotice || confirmRestart) && <p className="descent-notice" role="status">{confirmRestart ? "Starting again replaces this run. Your other saves are kept." : saveNotice}{saveBlocked && <button onClick={() => window.location.reload()}>Resume saved run</button>}</p>}
    <div className="descent-start-card" data-keyboard-action-scope data-keyboard-actions><div><p className="descent-kicker">YOUR STARTING KIT</p><h2>100 HP · 3 potions · no relic</h2><p>Gold and upgrades stay on the floor until you walk over and pick them up. Collected armor and weapon upgrades are equipped automatically for this run.</p></div><button data-keyboard-default="true" disabled={saveBlocked} onClick={() => void start(invalidSave || confirmRestart)}>{invalidSave ? "Replace saved run & start" : confirmRestart ? "Start a new run" : "Start run"} <span>↗</span></button></div>
    {weeklyDefinition && <div className="weekly-entry-rules"><p><strong>The First Descent</strong> · Ten rooms, one shared seed. No wallet needed.</p>{version === 3 && <p>Choose a loan relic in Room 3. The boss in Room 10 awards a permanent relic.</p>}<p>Collect loot by walking to it, or leave it by walking through the door. Finish the boss relic choice to confirm your result.</p><p>New challenge every Monday at 00:00 UTC. This challenge ends {new Date(weeklyDefinition.endsAt).toLocaleDateString("en-GB",{timeZone:"UTC",day:"numeric",month:"long",year:"numeric"})} at 00:00 UTC.</p>{friendScore !== undefined && <p>Friend’s target: <strong>{friendScore.toLocaleString("en-US")} points</strong></p>}<details><summary>How points work</summary><p>Rooms × 10,000; clear bonus 5,000; HP × 20; gold × 5; potions × 100; equipment levels × 250; combat turns −10 each. Walking and reading cost no points. Results are verified by replay.</p></details></div>}
    <p className="descent-subtle">Saved in this browser when available. No payment, account or onchain rewards.</p>
    <div className="descent-entrance-links">{confirmRestart && <button onClick={() => setConfirmRestart(false)}>Keep playing</button>}{legacySaveAvailable && <Link href="/play?legacy=1">Continue saved First Descent</Link>}{weeklyId && <Link href={`/challenge/${weeklyId}/leaderboard`}>Weekly leaderboard</Link>}<Link href="/practice">Endless Practice</Link><Link href="/">All modes</Link></div>
  </section></main>;

  if (loanDue) return <main className="descent-shell weekly-armory" data-challenge-id={weeklyId} data-descent-phase="loan" data-descent-revision={run.revision} data-rules-version={version}>
    {header}
    <section className="weekly-armory-desk" aria-labelledby="armory-heading" data-keyboard-action-scope>
      <p className="descent-kicker">ROOM 3 · THE GUARD’S OFFICE</p>
      <h1 id="armory-heading">Borrow a relic.</h1>
      <p className="weekly-loan-note">“One per employee. Management counts them.” <span>— Thud</span></p>
      <p>Equip one for the fights ahead. Return it when the Room 10 boss falls.</p>
      {saveNotice && <p role="status">{saveNotice} {saveBlocked && <button onClick={() => window.location.reload()}>Resume saved run</button>}</p>}
      <div className="weekly-loan-options" ref={sceneArea} data-keyboard-actions>
        {WEEKLY_LOANS.map(({action,relic},index) => {
          const item=getRelicDefinition(relic);
          return <button key={action} className="weekly-loan-option" data-loan={action} data-keyboard-default={index === 0 ? "true" : undefined} disabled={busy || saveBlocked} onClick={() => void act(action)}>
            <Image src={item.imageSrc!} alt="" width={90} height={90}/>
            <strong>{item.name}</strong><span>{item.effect}</span><small>{item.tradeoff}</small>
            <span className="weekly-loan-sign">Equip {item.name} <i aria-hidden="true">›</i></span>
          </button>;
        })}
      </div>
    </section>
  </main>;

  const g=run.game, room=roomNumber(run), roomInfo=ROOMS[room-1], art=ENEMY_ART[g.monsterType], intent=enemyIntent(g.monsterType,run.roomTurns);
  const monsterDescription=getMonsterLogPersona(g.monsterType,room).encounters[0];
  const relic=g.equippedRelic > 0 ? getRelicDefinition(g.equippedRelic) : null;
  const rewardRelic=p === "reward" && g.relicOfferId > 0 ? getRelicDefinition(g.relicOfferId) : null;
  const reply=incomingRange(g);
  const combat=p === "combat", recovery=p === "recovery", terminal=p === "won" || p === "lost";
  const potionDisabled=busy || (!combat && !recovery) || g.potions === 0 || g.hp >= g.maxHp || (combat && g.combatPotionsUsed >= (g.monsterType === 3 ? 3 : 2));
  const safePotionPhase=p === "loot" || recovery;
  const safePotionDisabledReason=busy ? "Another action is in progress."
    : g.potions === 0 ? "No potions left."
    : g.hp >= g.maxHp ? "HP is already full."
    : null;
  const safePotionControl=safePotionPhase ? <InventoryPotions potions={g.potions}
    onUse={() => void act("potion")} disabledReason={safePotionDisabledReason} healAmount={weeklyId ? Math.min(25,g.maxHp-g.hp) : undefined} /> : null;
  const actualGameHud=<GameHud hp={g.hp} maxHp={g.maxHp} potions={g.potions} maxPotions={5}
    gold={g.gold} weaponLevel={g.weaponLevel} weaponBonus={g.weaponLevel*2}
    armorLevel={g.armorLevel} armorAbsorption={g.armorLevel} armorReductionPercent={50}
    room={room} combatPotions={combat ? {used:g.combatPotionsUsed,limit:g.monsterType === 3 ? 3 : 2} : undefined} />;
  const supply = supplyPrices(g), camp = campPrices(g);
  const potionsBought = room === 5 ? g.supplyPotionsBought : g.campPotionsBought;
  const potionOffer = {
    action: room === 5 ? "supply-potion" : "camp-potion",
    title: "Potion", cost: room === 5 ? supply.potion : camp.potion,
    detail: `Carry one more potion · ${2-potionsBought} in stock`,
    reason: potionsBought >= 2 ? "Sold out" : g.potions >= 5 ? "Potion bag full"
      : weeklyId && run.pendingLoot?.potions && g.potions === 4 ? "Collect your floor potion to fill the last slot" : null,
  } as const;
  const shop: { action: ShopAction; title: string; cost: number; detail: string; reason?: string | null }[] = room === 5 ? [
    {action:"supply-bandage",title:"Bandage",cost:supply.bandage,detail:`HP ${g.hp} → ${Math.min(g.maxHp,g.hp+25)} · once`,reason:g.supplyBandageUsed ? "Already used" : g.hp >= g.maxHp ? "HP full" : null},
    potionOffer,
  ] : [
    {action:"camp-rest",title:"Rest",cost:camp.rest,detail:`HP ${g.hp} → ${Math.min(g.maxHp,g.hp+30)} · once`,reason:g.campRestUsed ? "Already used" : g.hp >= g.maxHp ? "HP full" : null},
    potionOffer,
    {action:"camp-weapon",title:"Weapon +1",cost:camp.weapon,detail:`Level ${g.weaponLevel} → ${g.weaponLevel+1} · +2 base damage`},
    {action:"camp-armor",title:"Armor +1",cost:camp.armor,detail:`Level ${g.armorLevel} → ${g.armorLevel+1} · absorbs 1 more damage, up to 50%`},
  ];
  const roomStatus=p === "lost" ? "FALLEN" : p === "loot" ? "LOOT DROPPED" : g.monsterHp === 0 ? "CLEARED" : combat ? "COMBAT" : "ENTERING";
  const sceneLoot=p === "loot" && run.pendingLoot ? {type:g.lastLootType,amount:g.lastLootAmount,gold:run.pendingLoot.gold,relicId:0} : undefined;
  const combatDock=combat ? <DescentCombatPanel run={run} busy={busy} onAction={action => void act(action)} /> : null;
  const firstMove = weeklyId && combat && room === 1 && run.roomTurns === 0;
  const feedbackTitle=firstMove ? "Your move" : feedback?.title ?? (p === "loot" ? "Loot is waiting." : roomInfo.note);
  const feedbackDetail=firstMove ? "Attack is steady. Storm can miss. A killing blow stops the reply." : feedback?.detail ?? (p === "explore" ? "Tap the floor or use WASD to walk. Use the arrow keys to choose Approach." : p === "loot" ? "Tap the loot to collect it, or tap the door to continue without it." : "Your health, inventory and room progress have been restored.");
  const renderReport=(mobile=false) => <div className={`descent-report ${mobile ? "descent-mobile-report" : ""}`} role="status" aria-live="polite" aria-atomic="true" data-tone={feedback?.tone} data-phase={p}><strong>{feedbackTitle}</strong><p>{feedbackDetail}</p>{p !== "loot" && <button className="descent-report-log" onClick={() => logDialog.current?.showModal()} aria-label="Open dungeon log">Log ›</button>}</div>;
  const renderSaveRecovery=() => saveNotice ? <p className="descent-notice" role="status">{saveNotice}{saveBlocked && <button onClick={() => window.location.reload()}>Resume saved run</button>}</p> : null;
  const renderMerchant=() => hasMerchant ? <section className="descent-merchant descent-mobile-sheet-card" aria-label="Kevin's shop">
    <header className="dungeon-shop-title"><h2>Kevin&apos;s shop</h2><button autoFocus onClick={() => setShopOpen(false)} aria-label="Close Kevin's shop">Close</button></header>
    {renderSaveRecovery()}
    <ShopVitals hp={g.hp} maxHp={g.maxHp} gold={g.gold} potions={g.potions} weapon={g.weaponLevel} armor={g.armorLevel} /><ShopKeeper camp={room === 9} /><div className="descent-shop-actions" data-keyboard-actions>{shop.map((item,index) => {
      const reason=item.reason ?? (g.gold < item.cost ? `Need ${item.cost-g.gold} more gold` : null);
      return <button key={item.action} data-keyboard-default={index === 0 ? "true" : undefined} disabled={busy || Boolean(reason)} onClick={() => void act(item.action)}><strong>{item.title}<span>{item.cost} gold</span></strong><small>{item.detail}</small>{reason && <small className="shop-unavailable">{reason}</small>}</button>; })}</div>
  </section> : null;
  const renderReward=(mobile=false) => rewardRelic?.imageSrc ? <section className={`descent-result ${mobile ? "descent-mobile-sheet-card" : ""}`} data-keyboard-action-scope aria-label="Boss relic reward"><p className="descent-kicker">MANAGEMENT DEFEATED</p><h2>The org chart has a vacancy.</h2>{mobile && renderSaveRecovery()}<Image src={rewardRelic.imageSrc} alt="" width={105} height={105} /><h3>{rewardRelic.name}</h3><p>{rewardRelic.effect}</p><p className="descent-subtle">The relic is yours. Choose whether to equip it.</p><div className={`descent-result-actions ${mobile ? "descent-mobile-result-actions" : ""}`} data-keyboard-actions><button data-keyboard-default="true" disabled={busy} onClick={() => void act("claim")}>Keep relic</button><button disabled={busy} onClick={() => void act("claim-equip")}>Equip relic & finish</button></div></section> : null;
  const renderTerminal=(mobile=false) => terminal && weeklyId ? <section className={`descent-result ${mobile ? "descent-mobile-sheet-card" : ""}`} data-keyboard-action-scope>{renderSaveRecovery()}<WeeklyRunResult run={run as WeeklyDescent} onPlay={() => void start()} onchainNetwork={onchainNetwork} referral={referral} /></section> : terminal ? <section className={`descent-result ${mobile ? "descent-mobile-sheet-card" : ""}`} data-keyboard-action-scope><p className="descent-kicker">{p === "won" ? "DESCENT COMPLETE" : "EXIT INTERVIEW"}</p><h2>{p === "won" ? "You survived management." : "A short career. A useful lesson."}</h2>{mobile && renderSaveRecovery()}{mobile && <div className="descent-result-actions descent-mobile-result-actions" data-keyboard-actions><button data-keyboard-default="true" onClick={() => setConfirmRestart(true)}>Start another run</button><Link href="/">Explore other modes</Link></div>}<dl><div><dt>Rooms cleared</dt><dd>{g.roomsCleared} / 10</dd></div><div><dt>Turns</dt><dd>{run.turns}</dd></div><div><dt>Damage dealt</dt><dd>{run.damageDealt}</dd></div><div><dt>Potions used</dt><dd>{run.potionsUsed}</dd></div></dl><p>{p === "lost" ? `Your last reply cost ${g.lastMonsterDamage} HP. Watch your remaining HP and use potions before the next exchange.` : "The next run starts at 100 HP with three potions and no relic."}</p>{!mobile && <div className="descent-result-actions" data-keyboard-actions><button data-keyboard-default="true" onClick={() => setConfirmRestart(true)}>Start another run</button><Link href="/">Explore other modes</Link></div>}<PracticeContinuation run={run} /></section> : null;
  const recoveryPotion=recovery ? <button disabled={potionDisabled} onClick={() => void act("potion")} aria-label={`Potion, heal 25 HP safely, ${g.potions} remaining`}>Use potion · +25 HP · {g.potions} left</button> : null;
  const restartFromMenu=() => weeklyId && terminal ? void start() : setConfirmRestart(true);
  const mobileTopOverlay=<div className="descent-mobile-top">
    <div className="descent-mobile-topbar">
      <details className="descent-mobile-menu"><summary aria-label="Open game menu">☰ <span>Menu</span></summary><div className="descent-mobile-menu-panel">
        <p className="descent-kicker">{weeklyId ? `WEEKLY · ${weeklyId}` : "THE FIRST DESCENT"}</p><h2>Dungeon menu</h2>{friendScore !== undefined && <p>Friend’s target: {friendScore.toLocaleString("en-US")} points</p>}
        <details><summary>How to play</summary><p>Tap the floor or use WASD to walk. Use the arrow keys to choose room and combat actions, then press Enter. After a victory, tap the loot or use the door to continue. Armor and weapon upgrades apply as soon as you collect them. Relics have a separate equip choice.</p></details>
        {p !== "loot" && <details><summary>Dungeon journal · {run.turns} turns</summary><div className="descent-mobile-journal">{g.log.map((line,i) => <p key={i}>{line}</p>)}</div></details>}
        {recoveryPotion}
        <button onClick={restartFromMenu} disabled={busy}>Start again</button>{weeklyId && <Link href={`/challenge/${weeklyId}/leaderboard`}>Weekly leaderboard</Link>}<Link href="/practice">Endless Practice</Link><Link href="/">All modes</Link>
      </div></details>
      <div className="descent-mobile-room"><strong>Room {room} / 10</strong><span>{roomInfo.title} · {roomStatus}</span></div>
      <button className="descent-mobile-sound" onClick={audio.toggleSound} disabled={!audio.available} aria-label={soundLabel} aria-pressed={audio.enabled}>{audio.enabled ? "♫" : "♪"}<span>{audio.paused && audio.enabled ? "Resume" : audio.enabled ? "On" : "Off"}</span></button>
    </div>
    <div className="descent-mobile-progress" role="progressbar" aria-label={`Dungeon progress, room ${room} of 10`} aria-valuemin={1} aria-valuemax={10} aria-valuenow={room}><span style={{width:`${room*10}%`}} /></div>
    <div className="dungeon-original-hud">{actualGameHud}</div>
    {!terminal && p !== "reward" && <DescentEnemyStatus name={art.name} hp={g.monsterHp} maxHp={g.monsterMaxHp} incoming={range(reply)} isBoss={g.monsterType === 3} />}
    {saveNotice && <div className="descent-mobile-notice" role="status"><span>{saveNotice}</span>{saveBlocked && <button onClick={() => window.location.reload()}>Resume saved run</button>}</div>}
    {p === "reward" && <div className="descent-mobile-phase-sheet">{renderReward(true)}</div>}
    {terminal && !sidebarControls && <div className="descent-mobile-phase-sheet">{renderTerminal(true)}</div>}
  </div>;
  const mobileFooter=<div className="descent-mobile-footer">
    {renderReport(true)}
    {safePotionControl && <div className="recovery-heal dungeon-recovery-controls">{safePotionControl}</div>}
  </div>;
  return <main className="descent-shell" data-descent-phase={p} data-descent-revision={run.revision} data-challenge-id={weeklyId} data-rules-version={version}>{header}
    <div className="dungeon-desktop-status dungeon-original-hud">{actualGameHud}</div>
    {saveNotice && <p className="descent-notice" role="status">{saveNotice}{saveBlocked && <button onClick={() => window.location.reload()}>Resume saved run</button>}</p>}
    <div className="descent-room-heading"><div><p className="descent-kicker">{weeklyId && `${weeklyId} · `}ROOM {room} / 10 · {roomStatus}{friendScore !== undefined && ` · Friend: ${friendScore.toLocaleString("en-US")} points`}</p><h1>{roomInfo.title}</h1></div>
      <ol className="descent-map" aria-label="Dungeon progress">{ROOMS.map((r,i) => <li key={r.title} className={i < g.roomsCleared ? "cleared" : i+1 === room ? "current" : "unseen"} aria-label={`Room ${i+1}: ${i < g.roomsCleared ? "cleared" : i+1 === room ? "current" : "unexplored"}`} aria-current={i+1 === room ? "step" : undefined}><span>{i < g.roomsCleared ? "✓" : i+1 === room ? i+1 : "·"}</span></li>)}</ol>
    </div>
    <div className="descent-layout"><div className="descent-world" ref={sceneArea}>
      <DungeonScene weeklyActions={Boolean(weeklyId)} key={`${run.runId}:${room}`} view={{room,seed:run.seed,enemy:g.monsterType,enemyName:art.name,enemyHp:g.monsterHp,hp:g.hp,relic:g.equippedRelic,weapon:g.weaponLevel,armor:g.armorLevel,phase:p!,loot:sceneLoot,pending:busy,cue,cueId:run.revision,damage:g.lastPlayerDamage,incoming:g.lastMonsterDamage}}
        actions={{approach:() => void act("engage"),enter:() => void act("enter"),collect:() => void act("collect"),skipLoot:() => void act("skip-loot"),interact:() => audio.playAction("click"),merchant:hasMerchant ? () => setShopOpen(true) : undefined}}
        topOverlay={mobileTopOverlay} footer={mobileFooter}
        roomNotes={<RoomParchments monster={g.monsterHp > 0 ? {name:art.name,role:art.role,description:monsterDescription} : undefined}
          speech={{name:art.name,monsterType:g.monsterType,room,phase:p!,cue,cueId:run.revision,roomTurns:run.roomTurns,hp:g.monsterHp,maxHp:g.monsterMaxHp,damage:g.lastPlayerDamage}} />}
        presentationOverlay={p !== "explore" ? <MonsterReveal enemy={g.monsterType} name={art.name} role={art.role} description={monsterDescription} hp={g.monsterHp} maxHp={g.monsterMaxHp} phase={p!} roomTurns={run.roomTurns} cueId={run.revision} pending={busy} /> : undefined}>
        {!sidebarControls && combatDock}
      </DungeonScene>

      {renderReport()}
    </div><aside className="descent-sidebar">
      {!terminal && p !== "reward" && <section className="descent-enemy-card" aria-label="Enemy intention"><Image src={art.src} alt={art.name} width={art.width} height={art.height} sizes="(max-width:760px) 100vw, 330px" className="descent-portrait" priority />
        <div><p className="descent-kicker">{art.role}</p><DescentEnemyStatus name={art.name} hp={g.monsterHp} maxHp={g.monsterMaxHp} incoming={range(reply)} isBoss={g.monsterType === 3} />
          {g.monsterHp > 0 ? <div className="descent-intent"><strong>{intent.name}</strong><p>{intent.hint}</p><small>The retaliation above lands only if the enemy survives your action.</small></div> : p === "loot" ? <div className="descent-intent"><strong>Loot dropped</strong><p>Walk to the drop to add it to your inventory.</p><small>Tap the loot to pick it up, or tap the door to leave it behind.</small></div> : <div className="descent-intent"><strong>Room secured</strong><p>{practiceLoot(g)}</p><small>{room === 9 ? "Camp arrival restored up to 15 HP." : "Heal safely, then enter the next room."}</small></div>}
        </div></section>}
      {sidebarControls && combatDock}
      {relic && relic.imageSrc && <section className="descent-relic-card" aria-label="Equipped relic"><Image src={relic.imageSrc} alt="" width={86} height={86} /><div><p className="descent-kicker">{version === 3 && g.roomsCleared < 10 ? "ON LOAN" : relic.rarity} · EQUIPPED</p><h2>{relic.name}</h2><p>{relic.effect}</p><p className="descent-relic-cost">{relic.tradeoff}</p></div><details><summary>How this relic changes your turn</summary><p>{combatRelicSummary(g,false)} on Attack.</p><p>{combatRelicSummary(g,true) ?? "Normal damage"} on Storm. Shown damage ranges include the relic.</p></details></section>}
      {safePotionControl && <div className="recovery-heal dungeon-recovery-controls">{safePotionControl}</div>}
      {renderReward()}
      {sidebarControls && renderTerminal()}
    </aside></div>
    {hasMerchant && <dialog ref={shopDialog} className="descent-shop-dialog" onClose={() => setShopOpen(false)} onCancel={() => setShopOpen(false)}>{renderMerchant()}</dialog>}
    {p !== "loot" && <details className="descent-journal"><summary>Dungeon journal · {run.turns} turns</summary>{g.log.map((line,i) => <p key={i}>{line}</p>)}</details>}
    <dialog ref={logDialog} className="descent-log-dialog" aria-label="Dungeon log"><header><h2>Dungeon log</h2><button autoFocus onClick={() => logDialog.current?.close()} aria-label="Close dungeon log">Close</button></header><p><strong>{feedbackTitle}</strong><br />{feedbackDetail}</p>{p !== "loot" && g.log.map((line,i) => <p key={i}>{line}</p>)}</dialog>
    <footer className="descent-footer"><span>{weeklyId ? `${weeklyId} · Shared weekly seed · Result verified by replay` : "Local run · Original combat rules · Progress saved in this browser"}</span><button onClick={restartFromMenu} disabled={busy}>Start again</button>{weeklyId && <Link href={`/challenge/${weeklyId}/leaderboard`}>Weekly leaderboard</Link>}<Link href="/">All modes</Link></footer>
  </main>;
}
