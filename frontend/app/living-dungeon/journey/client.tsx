"use client";
import { SoundControls, useJourneySound } from "./use-journey-sound";
import { campaignArrival } from "./campaign-arrival";
import { CampaignArrivalView } from "./campaign-arrival-view";
import { CampaignStatus, InspectedActions } from "./campaign-actions";
import { CharacterConversation } from "./character-conversation";
import { NpcChat } from "./npc-chat";
import type { QuickAction } from "./quick-actions";
import { fastAction } from "./fast-action";
import { CAMPAIGN_JOURNEY_CLIENT_TIMEOUT_MS } from "./request-deadline";
import { travelSelection } from "./travel-selection";
import { PassageTravel } from "./passage-travel";
import { swordCustodyDescription, swordCustodyItem, swordHeldByPlayer } from './sword-custody';
import { equippedSwordAvailable } from './unshackle';
import { rampDecision, type RampDecision } from './ramp-decision';
import { RoomMode } from './room-mode';
import { VoicePlayHelp } from './voice-play-help';
import { standaloneDisplay } from './fullscreen';
import { Introduction, useIntroduction } from './introduction-view';
import { INTRODUCTION_STEPS, introductionCopy } from './introduction';
import { useHandsFreeVoice } from './use-handsfree-voice';
import { parseVoiceCommand } from './voice-commands';
import { readingPages, voiceTargets, voiceWalkTarget } from './voice-navigation';
import { type SceneControl } from './scene';
import { travelsAlone, waitHereProposal } from "./milo-wait";
import { characterName, characterDialogue } from "../character-identity";
import {isMountedTorch} from "./rooms";
import {HEART_SCENARIO,heartJourney} from "./heart-rooms";
import { newSideSave, newExpandedSave, newDeeperSave, newHeartSave, DEEPER_SCENARIO, DEEP_ECHO_STORY, EXPEDITION_SAVE_KEY, EXPEDITION_SCENARIO, SIDE_SAVE_KEY, SIDE_SCENARIO, sideTrip, roomConnections, destinationName, deeperJourney } from "./side-trip";
import { alcoveSupplies } from "./alcove-supplies";
import { activeCompany, canFollow, following, companyProposal } from "./milo-company";
import { reportRules, reportDescription, reportIntroduction, reportStatus } from "./report-delivery";
import {chapterDescription,chapterRoomStory} from './chapter-description';
import {restraintDescription,restraintLabel,releaseMiloIdea} from './restraint-description';
import {chapterStartingIdeas} from './chapter-ideas';
import {newOpeningSave, newCampaignSave} from './side-trip';
import {campaignReadProposal} from './campaign-rules';
import {campaignRoomStory,campaignRoomGoal,campaignReaction} from './campaign-story';
import { commitDiscoveryAdoption } from "./discovery-adoption";
import { discoveryReadProposal, discoveryKnowledge } from "./discovery-rules";
import {CampaignGuidance,CampaignResume,CampaignFinale,CampaignKnowledge} from './campaign-view';
import {campaignDecisionPause} from './campaign-feedback';
import {OPENING_SAVE_KEY,CAMPAIGN_SAVE_KEY} from './save-keys';
import {openingStatus,openingWarning} from './opening-rules';
import {openingGoalNote,openingInspection,openingPendingWarning,openingReaction,openingRoomStory,openingSavedGoal} from './opening-story';
import {OpeningGoal,OpeningGuidance,OpeningMap,OpeningResume} from './opening-view';
import { canMiloFetch, suggestMiloHold, helperProposal, holdProposal } from "./milo-help";
import { connectedThings } from "./scene-details";
import { JourneyGuidance, practiceHint } from "./guidance";

import { useEffect, useEffectEvent, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { ROOK_PORTRAIT } from "../mind/art";
import { SAVE_KEY, GUIDE_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, turnLimit, roomConditions, upgradeLivingSave, newLivingSave, continueDeeperSave, continueHeartSave, walkingStep, checkpointCompanyWalk, type WalkMotion, here, echoKnowledge, itemCondition, PROMISES, relationship, binding, checkProposal, resolve, restoreSave, type Proposal, type Save } from "./engine";
import { combatProposal, combatStatus, journeyLost, opponents, subdued, vitality } from "./combat";
import { committedOutcomeLines } from "./outcome-lines";
import type { Reply } from "./ai.server";
import { ROOMS, roomDefinition } from "./rooms";
import {GateArtwork,LoadingRampArtwork} from "./painted-props";
import { LoosePropArt } from "./prop-art";
import { ECHO_WATER_ID, echoReserveView } from "./echo-reserve";
import { kevinThankYouOffer, thankYouGiftProposal } from "./item-agreements";
import { NpcMotiveView } from "./npc-motive-view";
import { JourneyScene, JourneyPortrait } from "./scene";
import { WaterJugArtwork, WallTorchArtwork } from "../item-art";
import { MobileSheet, useMobileJourney, type MobilePanel } from "./mobile-sheet";
import { MobileActionDock } from "./mobile-action-dock";
import { TillyBubble } from "./tilly-bubble";
import { useTillyVoice } from "./use-tilly-voice";
import { visibleOutcome } from "./outcome-summary";
import { spokenClarification, spokenOutcome } from "./voice-copy";
import { useDictation } from "./use-dictation";
import { type Point } from "./navigation";
import { sceneLocation } from "./scene-layout";
import styles from "./journey.module.css";
import { useSavedJourneys } from "./use-saved-journeys";
import { hasEarlierSavedGames } from "./saved-journeys";
import {ActionQueue,useActionQueue} from "./action-queue";
import { type RoomTurn } from "./room-events";
import { narratedPickupBatch } from "./pickup-narration";
import { stageRoomTurn } from "./interaction-staging";

import { prepareSave, MAX_JOURNAL_EVENTS, JOURNAL_FULL } from "./save-commit";
import { actionBinding, emptyConversation, type ConversationContext } from "./conversation";
import { readJourney } from "./journal-memory";
import { JournalMemoryView } from "./journal-memory-view";
import { livingAdvice } from "./living-world";
import { currentGoal, epilogue } from "./presentation";
import { travelFeedback } from "./travel-feedback";
import { JourneyEndingView } from "./ending-view";
import { canReturnFromSurface } from "./engine";
import { commitSurfaceReturn } from "./return-journey";

type Reviewed = { proposal: Proposal; snapshot: string };
type FailedIdea = { text: string; context: ConversationContext; snapshot: string; message: string; retryAt: number; continuation: boolean };
const discoveryAnimals = new Set(["safari-crocodile", "safari-wildebeest"]);
const exampleWords = ["Fight Gary with my sword.", "Disarm Gary so his attacks are less dangerous.", "Soak the cloak with water, then use it to smother the torch. Leave Gary alone for now.", "Wrap the bell in the cloak so I can carry it quietly.", "Ask Gary why he is guarding Milo, and listen to his answer.", "Ask Gary to lend me his key. I promise to return it before we leave.", "Build a screen from the planks and cloak, so I can use it to hide what I do next."];
const placeName = (place: string) => ({ player: "Your satchel", gary: "Gary carries", kevin: "Kevin carries", witness: "Miss Morgue carries", echo: "The Chairman Below carries", thud:"Thud carries", overseer:"Overseer carries", milo: "Milo carries", entry: "Entrance", table: "Worktable", gate: "Exit gate" }[place] ?? place);
export default function JourneyClient({ learning = false, sidePractice = false, expanded = false, deeper = false, heart: heartMode = false, opening: openingMode = false, campaign = false }: { learning?: boolean; sidePractice?: boolean; expanded?: boolean; deeper?: boolean; heart?: boolean; opening?: boolean; campaign?: boolean }) {
  const savedGames = useSavedJourneys();
  const opening = openingMode || campaign;
  const heart = heartMode || opening;
  const [resumingOpening,setResumingOpening] = useState(false);
  const [openingRemark,setOpeningRemark] = useState<string | null>(null);
  const [fullHistoryRequest, setFullHistoryRequest] = useState(0);
  const mobile = useMobileJourney();
  const queue=useActionQueue();
  const [queueExpanded,setQueueExpanded]=useState<boolean|null>(null);
  const [finishedMoment,setFinishedMoment]=useState("");
  const [activePanel, setActivePanel] = useState<MobilePanel | null>(null);
  const [extraDictation, setExtraDictation] = useState("");
  const [voiceOpen, setVoiceOpen] = useState(false), [spokenEnabled, setSpokenEnabled] = useState(false);
  const [spokenCaption, setSpokenCaption] = useState(""), [spokenPhase, setSpokenPhase] = useState<"idea" | "proposal" | "outcome">("idea");
  const voiceMode = useRef(false);
  const [immersive, setImmersive] = useState(false);
  const [camera,setCamera]=useState({zoom:1,x:50,y:50});
  const [rampPrototype,setRampPrototype]=useState(false),[rampChoice,setRampChoice]=useState<RampDecision|null>(null);
  const seenRampChoices=useRef<string[]>([]);
  const [voiceHeard, setVoiceHeard] = useState(''), [voiceNotice, setVoiceNotice] = useState('');
  const [voiceHelpOpen, setVoiceHelpOpen] = useState(false);
  const reading = useRef({ pages: [] as string[], page: 0 });
  const voiceChoice = useRef<{kind:'inspect'|'walk'; ids:string[]}|null>(null);
  const pendingIdea = useRef<{text: string; context: ConversationContext; continuation: boolean} | null>(null);
  const sceneControl = useRef<SceneControl | null>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const url = new URL(window.location.href);
      const roomEntry = url.searchParams.get('view') === 'room';
      let preferred = standaloneDisplay();
      try {
        const storedView = localStorage.getItem('delveworn-room-view-v1');
        if (storedView !== null) preferred = storedView === 'room';
      } catch {}
      setImmersive(roomEntry || preferred);
      // Home Screen entry changes this visit, never the player's saved preference.
      if (roomEntry) {
        url.searchParams.delete('view');
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function setRoomMode(enabled: boolean) { setImmersive(enabled); setActivePanel(null); try { localStorage.setItem('delveworn-room-view-v1', enabled ? 'room' : 'page'); } catch {} }

  const cancelConversationRef = useRef<() => void>(() => {});
  const voice = useTillyVoice();
  const sound = useJourneySound();
  const setRoomSoundMix = sound.setMix;
  const longer=deeper||heart;
  const saveKey = campaign ? CAMPAIGN_SAVE_KEY : opening ? OPENING_SAVE_KEY : heart ? HEART_SAVE_KEY : deeper ? DEEPER_SAVE_KEY : expanded ? EXPEDITION_SAVE_KEY : sidePractice ? SIDE_SAVE_KEY : learning ? GUIDE_SAVE_KEY : SAVE_KEY;
  const [continuation, setContinuation] = useState<{key:string;name:string}|null>(null);
  const [continuationNotice,setContinuationNotice]=useState("");
  const [showLastOutcome,setShowLastOutcome]=useState(false);
  const [quickActionOutcome, setQuickActionOutcome] = useState(false);
  const [memoryDraft,setMemoryDraft]=useState("");
  const [memoryNotice,setMemoryNotice]=useState("");
  const [editingNote,setEditingNote]=useState<string|null>(null);
  const [conversation, setConversation] = useState<ConversationContext>(emptyConversation);
  const [guideOpen, setGuideOpen] = useState(learning);
  const [journey, setJourney] = useState<{ save: Save; replay?: ReturnType<typeof readJourney> } | null>(null);
  const save = journey?.save ?? null;
  const [words, setWords] = useState("");
  const [review, setReview] = useState<Reviewed | null>(null), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [failedIdea, setFailedIdea] = useState<FailedIdea | null>(null);
  const [ideaRetryIn, setIdeaRetryIn] = useState(0);
  useEffect(() => {
    if (!failedIdea) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((failedIdea.retryAt - Date.now()) / 1000));
      setIdeaRetryIn(seconds);
      if (seconds === 0) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [failedIdea]);
  const [moment, setMoment] = useState<RoomTurn | null>(null);
  const [narrationHold, setNarrationHold] = useState<string | null>(null);
  const showRoomResult=useEffectEvent(()=>{if(!quickActionOutcome && !queue.hasDraft())document.getElementById("journey-room")?.scrollIntoView({behavior:"instant",block:"start"});});
  useEffect(() => {
    if (!moment) return;
    // Wait for the mobile sheet to close before bringing the committed action into view.
    // An instant move avoids Safari racing a smooth scroll against the next control tap.
    const frame = requestAnimationFrame(() => showRoomResult());
    return () => cancelAnimationFrame(frame);
  }, [moment]);
  const [selected, setSelected] = useState<string | null>(null), [result, setResult] = useState<string[]>([]), [storageNotice, setStorageNotice] = useState("");
  const [portraitReply, setPortraitReply] = useState<{ receipt: string; reaction?: string } | null>(null);
  const [portraitWriting, setPortraitWriting] = useState(false);
  const [unreadableSavedData, setUnreadableSavedData] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false), [confirmReset, setConfirmReset] = useState(false);
  const current = useRef<Save | null>(null), storedRaw = useRef<string | null>(null), canSave = useRef(true);
  const request = useRef<{ generation: number; controller: AbortController | null }>({ generation: 0, controller: null });
  const panel = useRef<HTMLDivElement>(null);
  const inspectionPanel = useRef<HTMLElement>(null);
  function stop(message = "Stopped waiting. Your words and room are unchanged.") {
    queue.pause("Queue paused after an interruption. Check the room before resuming.");
    setFailedIdea(null);
    request.current.generation++; request.current.controller?.abort(); request.current.controller = null; setBusy(false); setMessage(message);
  }
  const externalSaveChanged=useEffectEvent(()=>{stop("Another tab changed this journey. Reload to continue with that room.");setReview(null);setConflict(true);});
  const handsFree = useHandsFreeVoice({ onText: handleVoiceText, onSpeechStart: voiceInterrupt, onEnd: reason => { voiceMode.current=false; if (reason==='hidden'||reason==='error') voiceInterrupt(); }, outputActive: voice.active, outputText: spokenCaption, outputHeld: sound.isOutputActive });
  function edit(value: string) { queue.pause("You are changing your approach. Resume the queue when ready."); setFailedIdea(null); cancelConversationRef.current(); voiceMode.current = handsFree.interrupt(); voice.stop(); setSpokenCaption(""); if (busy) stop(""); setWords(value); setReview(null); setResult([]); setMessage(""); }
  const dictation = useDictation(text => {
    const combined = [words.trim(), text].filter(Boolean).join(" ");
    if (combined.length > 1000) { setExtraDictation(text); return; }
    edit(combined);
  });
  function closeVoice() { if (voiceMode.current && request.current.controller) stop(""); handsFree.stop(); conversationMic.cancel(); voice.stop(); voiceMode.current = false; setVoiceOpen(false); }
  // A room control interrupts the current reply, not the player-enabled mic session.
  function prepareManualAction() {
    dictation.cancel(); conversationMic.cancel(); voiceMode.current = handsFree.interrupt(); voice.stop();
    setVoiceOpen(false);
  }
  // Browsing the room hides the portrait, but does not withdraw a spoken reply.
  // Only an explicit close, a new request or leaving the page cancels readback.
  function dismissVoice() {
    conversationMic.cancel();
    setVoiceOpen(false);
  }
  function navigate(next: MobilePanel | null) { dictation.cancel(); dismissVoice(); setActivePanel(next); }
  function startConversation() {
    handsFree.stop();
    queue.pause("Queue paused while you speak with Tilly.");
    setFailedIdea(null); setMessage("");
    dictation.cancel(); voice.stop(); voice.unlock(); voiceMode.current = true;
    setSpokenEnabled(true); setVoiceOpen(true); setActivePanel(null); void conversationMic.start();
  }
  function listen() { voice.unlock(); void voice.say(spokenCaption); }
  function voiceDetails() { setShowLastOutcome(true); dismissVoice(); setActivePanel("rook"); if (!mobile && !immersive) requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  function openVoice() {
    queue.pause("Queue paused while you speak with Tilly.");
    dictation.cancel(); setActivePanel(null); setVoiceOpen(true); voiceMode.current = true;
    if (failedIdea) { setSpokenCaption(""); setSpokenPhase("idea"); }
    else if (review && world) { setSpokenCaption(spokenClarification(world, review.proposal)); setSpokenPhase("proposal"); }
    else if (result.length) { setSpokenCaption(spokenOutcome(result,world)); setSpokenPhase("outcome"); }
    else { setSpokenCaption(message); setSpokenPhase("idea"); }
  }

  function idea(text: string) {
    edit(text); setResult([]);
    if (portraitPerson) {
      setPortraitReply(null);
      setPortraitWriting(true);
    } else setActivePanel("rook");
    requestAnimationFrame(() => document.getElementById("journey-words")?.focus());
  }
  function canOpenPortrait(id: string) {
    return campaign && id !== "player" && !discoveryAnimals.has(id) && world && !world.won && !journeyLost(world) &&
      visibleThings.some(thing => thing.id === id && thing.kind === "person") &&
      !opponents(world).length && !subdued(world, id);
  }
  function resetPortrait() {
    if (portraitWriting && request.current.controller) stop("Conversation closed. Your draft is still available with Tilly.");
    setPortraitReply(null);
    setPortraitWriting(false);
  }
  function selectThing(id: string) {
    resetPortrait();
    setSelected(id);
    if (canOpenPortrait(id)) {
      queue.pause("Queue paused while you speak with a character.");
      navigate("inspect");
    } else if (mobile || immersive) navigate("inspect");
    else if (campaign) {
      navigate(null);
      requestAnimationFrame(() => inspectionPanel.current?.focus());
    }
  }
  function closePortrait() {
    resetPortrait();
    setSelected(null);
    navigate(null);
  }
  function readSource(id: string) {
    if (!world || !save || busy || conflict) return;
    const proposal = discoveryReadProposal(world, id) ?? campaignReadProposal(world, id);
    if (!proposal) return;
    // Reading records the real source without running time, movement or NPC reactions.
    if (act({ proposal, snapshot: binding(save) }, true)) setResumingOpening(false);
  }
  function writeInstead() {
    closeVoice(); dictation.cancel(); setReview(null); setActivePanel("rook"); setResult([]);
    requestAnimationFrame(() => document.getElementById("journey-words")?.focus());
  }
  function openWriting() {
    prepareManualAction(); setShowLastOutcome(false); setActivePanel("rook");
    // Returning to a clarification should show the question before opening a keyboard.
    if (!failedIdea && !review && (!world || !opponents(world).length)) requestAnimationFrame(()=>document.getElementById("journey-words")?.focus());
  }
  function beginDictation() { closeVoice(); void dictation.start(); }

  const cancelDictation = dictation.cancel;
  useEffect(() => { if (conflict) cancelDictation(); }, [conflict, cancelDictation]);
  useEffect(() => cancelDictation, [mobile, cancelDictation]);

  useEffect(() => {
    const pendingRequest = request.current;
    const initialize = requestAnimationFrame(() => {
    let loaded: Save, raw: string | null = null;
    setUnreadableSavedData(null);
    try {
      raw = localStorage.getItem(saveKey); storedRaw.current = raw;
      const parsed: unknown = raw !== null ? JSON.parse(raw) : null;
      if (raw !== null && (!restoreSave(parsed) || (campaign ? (parsed as Save).campaignVersion !== 1 : (parsed as Save).campaignVersion !== undefined) || (opening ? (parsed as Save).version !== 16 || (parsed as Save).scenario !== HEART_SCENARIO || Boolean((parsed as Save).origin) : (parsed as Save).version === 16) || (heart ? (parsed as Save).scenario !== HEART_SCENARIO : deeper ? (parsed as Save).scenario !== DEEPER_SCENARIO : expanded ? (parsed as Save).scenario !== EXPEDITION_SCENARIO : sidePractice ? (parsed as Save).scenario !== SIDE_SCENARIO : Boolean((parsed as Save).scenario)))) throw new Error("invalid");
      if (raw !== null) loaded = upgradeLivingSave(parsed as Save);
      else loaded = (campaign ? newCampaignSave() : opening ? newOpeningSave() : heart ? newHeartSave() : deeper ? newDeeperSave() : expanded ? newExpandedSave() : sidePractice ? newSideSave() : newLivingSave());
      if (opening) setResumingOpening(raw !== null && (loaded.entries.length > 0 || Boolean(loaded.archive?.events.length)));
      if (longer && !opening && raw === null) {
        for (const [key,name] of (heart ? [[DEEPER_SAVE_KEY,"longer journey"]] : [[EXPEDITION_SAVE_KEY,"expanded journey"],[SAVE_KEY,"earlier journey"]])) {
          try { const sourceRaw=localStorage.getItem(key); if (!sourceRaw) continue; const source=JSON.parse(sourceRaw) as Save; const earlier=restoreSave(source); if (earlier?.room===(heart?8:3) && !journeyLost(earlier) && (heart?[14]:[11,13]).includes(source.version)) { setContinuation({key,name}); break; } } catch { /* Keep the original unreadable save untouched. */ }
        }
      }
    } catch { loaded = (campaign ? newCampaignSave() : opening ? newOpeningSave() : heart ? newHeartSave() : deeper ? newDeeperSave() : expanded ? newExpandedSave() : sidePractice ? newSideSave() : newLivingSave()); canSave.current = false; setUnreadableSavedData(raw); setStorageNotice("This room is running for this visit only: its saved data could not be read. Existing data has been left untouched."); }
    current.current = loaded; setJourney({ save: loaded });
    });
    const changed = (event: StorageEvent) => {
      if (event.key === saveKey || event.key === null) { externalSaveChanged(); }
    };
    window.addEventListener("storage", changed);
    return () => { cancelAnimationFrame(initialize); pendingRequest.generation++; pendingRequest.controller?.abort(); window.removeEventListener("storage", changed); };
  }, [saveKey, sidePractice, expanded, deeper, heart, longer, opening, campaign]);
  const { replay, visibleThings } = useMemo(() => {
    const replay = journey?.replay ?? (journey ? readJourney(journey.save) : null);
    if (!replay) return { replay, visibleThings: [] };
    const world = replay.world;
    const custody = swordCustodyItem(world);
    const visibleThings = here(world);
    return {
      replay,
      visibleThings: custody && (custody.room === world.room || custody.room === "party") ? [...visibleThings, custody] : visibleThings,
    };
  }, [journey]);
  const world = replay?.world ?? null;
  const [dismissedArrival, setDismissedArrival] = useState<string | null>(null);
  const arrival = world && dismissedArrival !== world.runId ? campaignArrival(world) : null;
  const introduction = useIntroduction(Boolean(save), Boolean(!campaign && save && !save.entries.length && !save.origin && !save.archive));
  const inspected = visibleThings.find(t => t.id === selected);
  const portraitPerson = activePanel === "inspect" && inspected && canOpenPortrait(inspected.id) ? inspected : null;
  const writingInPortrait = Boolean(portraitPerson && portraitWriting);

  const fetchable = !!(world && !world.won && !journeyLost(world) && inspected && inspected.id!=="equipped-sword" && canMiloFetch(world,inspected));
  const holdable = !!(world && !world.won && !journeyLost(world) && inspected && suggestMiloHold(world,inspected));
  const sluiceHoldable = !!(world && world.room===6 && !world.won && !journeyLost(world) && inspected && suggestMiloHold(world,inspected,"works-sluice"));
  function persist(next: Save): boolean {
    const prepared = prepareSave(next, readJourney);
    if (!prepared.ok) { setStorageNotice(prepared.message); return false; }
    next = prepared.save;
    if (canSave.current) {
      try {
        if (localStorage.getItem(saveKey) !== storedRaw.current) { setConflict(true); stop("Another tab changed this room. Reload before acting."); return false; }
        localStorage.setItem(saveKey, prepared.raw); storedRaw.current = prepared.raw;
      } catch { canSave.current = false; setStorageNotice("Changes continue for this visit, but this browser could not save them. Reloading may lose this journey."); }
    }
    current.current = next; setJourney({ save: next, replay: prepared.replay }); if (canSave.current) setStorageNotice(""); return true;
  }
  function downloadJourney() {
    if (!current.current) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(current.current, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `living-dungeon-${current.current.runId}.json`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function downloadOriginalSavedData() {
    if (unreadableSavedData === null) return;
    const url = URL.createObjectURL(new Blob([unreadableSavedData], { type: "application/octet-stream" }));
    const link = document.createElement("a"); link.href = url; link.download = "living-dungeon-original-saved-data.txt";
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const walkingFeetRef = useRef<(() => {player:Point;milo:Point} | null) | null>(null);
  function act(action: Reviewed, memoryOnly = false, quick = false, keepPortrait = writingInPortrait): boolean {
    // Consume the matching snapshot once, including for async AI replies. A late
    // reply, double tap or another tab cannot repeat an already committed turn.
    let latest = current.current;
    let now = latest === save ? world : latest && restoreSave(latest);
    if (!latest || !now || conflict || action.snapshot !== binding(latest)) return false;
    if (!memoryOnly) { cancelConversationRef.current(); dictation.cancel(); }
    try {
      const feet = !memoryOnly && following(now) ? walkingFeetRef.current?.() : null;
      if (feet) { latest = checkpointCompanyWalk(latest,feet); now = restoreSave(latest)!; }
      const roll = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * 100);
      const outcome = resolve(now, action.proposal, roll);
      const staged = stageRoomTurn(now, action.proposal, outcome);
      const next: Save = { ...latest, version: latest.version >= 4 ? latest.version : 3, entries: [...latest.entries, { proposal: action.proposal, roll, ...(!memoryOnly ? { scene: staged.positions! } : {}) }] };
      if (!persist(next)) return false;
      setFailedIdea(null); setVoiceNotice('');
      const decision=rampDecision(now,action.proposal,outcome,{enabled:rampPrototype,seen:seenRampChoices.current});
      if(decision){seenRampChoices.current.push(decision.id);setRampChoice(decision);try{localStorage.setItem('delveworn-ramp-prototype-seen-v1',JSON.stringify(seenRampChoices.current.slice(-100)));}catch{}}
      if (memoryOnly) { const pause = campaignDecisionPause(now, outcome); if(pause)queue.pause(pause); setMemoryNotice(outcome.changes.join(" ")); return true; }
      const reaction = campaign ? campaignReaction(now, outcome, quick ? action.proposal : undefined) : null;
      const journalLine = reaction && outcome.world.campaign?.events.find(event => event.id === reaction.id)?.text;
      const restagedReply = journalLine && reaction && reaction.text !== journalLine ? reaction.text : null;
      const committedLines = committedOutcomeLines(now, action.proposal, outcome);
      const lines = restagedReply ? committedLines.filter(line => line !== journalLine) : committedLines;
      const speaker = reaction?.speaker && outcome.world.things.find(thing => thing.id === reaction.speaker)?.name;
      const remark = reaction ? `${speaker ? `${speaker}: ` : ""}${reaction.text}` : null;
      const staysInPortrait = keepPortrait && now.room === outcome.world.room && !outcome.world.won &&
        !journeyLost(outcome.world) && !opponents(outcome.world).length;
      if (staysInPortrait) {
        const receipt = characterDialogue(visibleOutcome(outcome.world, lines));
        setPortraitReply({
          receipt,
          reaction: remark && reaction && !receipt.includes(reaction.text) ? characterDialogue(remark) : undefined,
        });
        setPortraitWriting(false);
      }
      const warning = openingWarning(outcome) ?? campaignDecisionPause(now, outcome);
      if(warning)queue.pause(warning);
      else if(action.proposal.garyDecision==='counteroffer')queue.pause("New terms were offered. Decide whether to accept them before resuming the queue.");
      else if(!outcome.success)queue.pause("The attempt did not finish as planned. Check the outcome before resuming.");
      if (opening) {
        setOpeningRemark(campaign ? remark : openingReaction(now, outcome));
        setResumingOpening(false);
      }
      setQuickActionOutcome(quick);
      setResult(lines); reading.current={pages:readingPages(lines.join(" ")),page:0};
      const stagedId = `${staged.id}:${latest.entries.length}`;
      const beats = restagedReply ? staged.beats.map(beat => beat.text === journalLine ? { ...beat, text: restagedReply } : beat) : staged.beats;
      setMoment({ ...staged, id: stagedId, beats });
      if (!staysInPortrait && (portraitPerson || !queue.hasDraft())) setActivePanel(null);
      setVoiceOpen(false);
      voice.stop();
      // Request the real receipt immediately. For a pure collection batch,
      // align the first frame with scheduled audio, not the network request.
      if (voiceMode.current) {
        voice.unlock(); const caption = spokenOutcome(lines,outcome.world);
        setSpokenCaption(caption); setSpokenPhase("outcome");
        if (!campaign && outcome.success && now.room === outcome.world.room && !outcome.world.won && !journeyLost(outcome.world) && narratedPickupBatch(staged)) {
          setNarrationHold(stagedId);
          const release = () => setNarrationHold(held => held === stagedId ? null : held);
          void voice.say(caption, { onPlaybackStarted: release, onSettled: release, startupTimeoutMs: 10_000 });
        } else void voice.say(caption);
      }
      setReview(null); setWords(""); setMessage(""); setConversation(emptyConversation());
      return true;
    } catch (error) { const note = error instanceof Error ? error.message : "That attempt is no longer possible."; queue.pause("The attempt could not finish. Check the room before resuming."); if (memoryOnly) setMemoryNotice(note); else { setMessage(note); setReview(null); } return false; }
  }
  function takeQuickAction(action: QuickAction) {
    if (!save || !world || request.current.controller || dictation.active || conflict || world.won || journeyLost(world)) return false;
    if (world.turn >= turnLimit(world) || save.entries.length + (save.archive?.events.length ?? 0) >= MAX_JOURNAL_EVENTS) {
      setStorageNotice(JOURNAL_FULL);
      return false;
    }
    prepareManualAction();
    stop("");
    setDismissedArrival(world.runId);
    setMemoryNotice("");
    const committed = act({ proposal: action.proposal, snapshot: binding(save) }, false, true, Boolean(portraitPerson));
    if (committed && !portraitPerson) {
      setSelected(null);
      setActivePanel(null);
    }
    return committed;
  }
  function acceptThankYou() {
    if (!save || !world || busy || conflict || !kevinThankYouOffer(world)) return;
    prepareManualAction(); stop("");
    act({proposal:thankYouGiftProposal(),snapshot:binding(save)}, false, Boolean(portraitPerson), Boolean(portraitPerson));
  }
  function helperAction(name: "bring" | "hold" | "cancel" | "wait" | "follow" | "stay", item = "", target?: string) {
    if (!save || !world || busy || conflict || journeyLost(world) || world.won) return;
    prepareManualAction(); stop("");
    act({proposal:name === "stay" ? waitHereProposal() : name === "follow" || name === "cancel" && activeCompany(world) ? companyProposal(name) : name === "hold" ? holdProposal(item,target ?? roomDefinition(world.room).door) : helperProposal(name,item),snapshot:binding(save)});
  }
  function prepareCombat(kind: "strike" | "disarm" | "defend" | "retreat", target = "player") {
    if (!save || !world || conflict || journeyLost(world)) return;
    prepareManualAction(); stop(""); setResult([]);
    act({ proposal: combatProposal(kind, target), snapshot: binding(save) });
  }
  function retryIdea(spoken = false) {
    if (!failedIdea || ideaRetryIn > 0 || request.current.controller) return;
    if (!current.current || actionBinding(current.current) !== failedIdea.snapshot) {
      setFailedIdea(null); setMessage("The room changed. Check your idea before sending it again."); return;
    }
    spoken = spoken || handsFree.active;
    voiceMode.current = spoken;
    if (spoken) voice.unlock();
    void ask(failedIdea.text, spoken, failedIdea.context, failedIdea.continuation);
  }
  function submitPromptOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter used to confirm an IME character must not send the whole idea.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    event.preventDefault();
    if (event.repeat || busy || dictation.active || conflict || !words.trim() || !world || world.turn >= turnLimit(world)) return;
    if (failedIdea) retryIdea();
    else void ask();
  }
  async function ask(text = words, spoken = false, context: ConversationContext = { ...conversation, selected }, queued = false) {
    if (!save || !world || request.current.controller || dictation.active || conflict || !text.trim() || world.won || journeyLost(world) || world.turn >= turnLimit(world)) return;
    if(!queued)queue.pause("You sent a new idea. Resume the remaining queue when ready.");
    if (save.entries.length + (save.archive?.events.length ?? 0) >= MAX_JOURNAL_EVENTS) { setStorageNotice(JOURNAL_FULL); return; }
    spoken = spoken || handsFree.active;
    if (!spoken) { cancelConversationRef.current(); voiceMode.current = false; setVoiceOpen(false); }
    voice.stop();
    if (spoken) { setSpokenCaption(""); setSpokenPhase("idea"); }
    const continuation=queued || context.turns.length>0 && queue.hasPlan();
    const queueTicket=queue.ticket();
    setVoiceNotice(''); pendingIdea.current = { text, context, continuation };

    const snapshot = actionBinding(save), generation = ++request.current.generation, requestId = crypto.randomUUID();
    const controller = new AbortController(); request.current.controller = controller;
    setBusy(true); setFailedIdea(null); setIdeaRetryIn(0); setReview(null); setMessage(""); setResult([]); setMoment(null);
    const keepIdea = (note: string, retrySeconds = 0) => {
      if (request.current.generation !== generation || !current.current || actionBinding(current.current) !== snapshot) return;
      queue.pause("Tilly could not reply. Retry or change this idea before resuming the queue.");
      const seconds = Number.isFinite(retrySeconds) ? Math.max(0, Math.min(86400, Math.ceil(retrySeconds))) : 0;
      setFailedIdea({ text, context, snapshot, message: note, retryAt: Date.now() + seconds * 1000, continuation });
      setIdeaRetryIn(seconds); setMessage("");
      if (spoken) setSpokenCaption("");
    };
    const timeout = setTimeout(() => controller.abort(), campaign ? CAMPAIGN_JOURNEY_CLIENT_TIMEOUT_MS : 21_000);
    try {
      const localProposal = campaign ? fastAction(world, text, context) : null;
      let reply: Reply;
      if (localProposal) {
        reply = { source: "rules", proposal: localProposal, revision: world.turn, runId: save.runId, requestId, firstAction: text, queuedActions: [], message: "" };
      } else {
        const response = await fetch("/api/living-dungeon/journey", { method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal, body: JSON.stringify({ text, save, requestId, conversation: context, sequenceContinuation: continuation }) });
        if (!response.ok) {
          keepIdea("Tilly’s reply was interrupted. Your idea is kept here; nothing happened in the room.", Number(response.headers.get("retry-after")));
          return;
        }
        reply = await response.json() as Reply;
      }
      if (request.current.generation !== generation || !current.current || actionBinding(current.current) !== snapshot) return;
      if (reply.runId !== save.runId || reply.revision !== world.turn || reply.requestId !== requestId) throw new Error("stale reply");
      if ((reply.source === "ai" || reply.source === "rules") && reply.proposal) {
        if(reply.queuedActions?.length){
          if(continuation){keepIdea("Tilly tried to change the waiting plan. Your current idea is kept; nothing happened.");return;}
          const adopted=queue.adopt(reply.queuedActions,queueTicket);
          if(adopted!=='added'){
            keepIdea(adopted==='full'?"Your queue is full. Remove waiting ideas and retry this request. None of its steps were carried out.":adopted==='cancelled'?"You cleared the queue while Tilly was thinking. This request is kept; none of its steps were carried out.":"Tilly’s plan could not be read safely. Your request is kept; nothing happened.");
            return;
          }
          setQueueExpanded(true);
        }
        const ready = { proposal: reply.proposal, snapshot: binding(current.current) };
        if (checkProposal(current.current === save ? world : restoreSave(current.current)!, reply.proposal).ok) { if(!act(ready))queue.pause("The room changed. Check your next idea before resuming."); }
        else {
          queue.pause("Tilly needs a detail. Answer her question before resuming the queue.");
          setReview(ready); reading.current={pages:readingPages(spokenClarification(world,reply.proposal)),page:0};
          setWords("");
          setConversation(() => ({ selected: context.selected, turns: [...context.turns, { attempt: reply.firstAction || text, question: reply.proposal!.reason || reply.proposal!.understanding, selected: context.selected }].slice(-4) }));
          if (spoken && voiceMode.current) { const caption = spokenClarification(world, reply.proposal); setSpokenCaption(caption); setSpokenPhase("proposal"); void voice.say(caption); }
          else requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
        }
      } else {
        keepIdea(reply.message || "Tilly could not reply. Your idea is kept here; nothing happened in the room.", reply.providerFailure?.retryAfterSeconds);
      }
    } catch { keepIdea("Tilly’s reply was interrupted. Your idea is kept here; nothing happened in the room."); }
    finally { clearTimeout(timeout); if (request.current.generation === generation) { setBusy(false); request.current.controller = null; pendingIdea.current = null; } }
  }
  const conversationMic = useDictation(text => {
    // The speech bubble is an explicit send flow; ordinary dictation stays editable.
    const combined = text.trim();
    if (combined.length > 1000) { setExtraDictation(text); voice.stop(); voiceMode.current = false; setVoiceOpen(false); setActivePanel("rook"); setReview(null); setResult([]); return; }
    setWords(combined); void ask(combined, true);
  });
  const conversationActive = Boolean(portraitPerson);
  useEffect(() => {
    setRoomSoundMix({
      conversationActive,
      voiceActive: voice.active,
      microphoneBusy: handsFree.status === "hearing" || dictation.active || conversationMic.active,
      voiceListening: handsFree.active,
    });
  }, [setRoomSoundMix, conversationActive, voice.active, handsFree.status, handsFree.active, dictation.active, conversationMic.active]);
  function announce(text: string) {
    const pages = readingPages(text); reading.current = { pages, page: 0 };
    setVoiceNotice(pages[0] ?? text); setSpokenCaption(pages[0] ?? text);
    if (voiceMode.current && pages.length) void voice.say(pages[0]);
  }
  function voiceInterrupt() {
    queue.pause("Queue paused after an interruption. Check the room before resuming.");
    sound.stopEffects(); voice.stop(); sceneControl.current?.stop();
    if (request.current.controller) {
      const interrupted = pendingIdea.current;
      stop('You interrupted the pending idea. Nothing from that request was carried out.');
      if (interrupted) setConversation({ selected: interrupted.context.selected, turns: [...interrupted.context.turns, { attempt: interrupted.text, question: 'This idea was interrupted before execution. What do you want to do instead?', selected: interrupted.context.selected }].slice(-4) });
      pendingIdea.current = null;
    }
  }
  function stopCurrentAction() {
    handsFree.interrupt(); voiceInterrupt();
    setVoiceNotice('Stopped. Completed actions remain unchanged.');
  }
  function handleVoiceText(text: string) {
    voiceMode.current=true; setVoiceHeard(text);
    let command = parseVoiceCommand(text);
    if (!command && voiceChoice.current && world) {
      const pending = voiceChoice.current;
      const options = visibleThings.filter(t => pending.ids.includes(t.id));
      const named = voiceTargets(world,text).filter(t => pending.ids.includes(t.id));
      const second = /^(?:the )?(?:other|second)(?: one| door| key)?[.!?]?$/i.test(text.trim());
      const first = /^(?:the )?first(?: one| door| key)?[.!?]?$/i.test(text.trim());
      const target = named.length === 1 ? named[0] : options.length === 2 && second ? options[1] : first ? options[0] : undefined;
      if (target) command = {kind:pending.kind,target:target.id};
    }
    if(command?.kind==='pause-queue'){queue.pause('Resume when you are ready.');announce('Queue paused. The current completed action stays unchanged.');return;}
    if(command?.kind==='clear-queue'){queue.clear();announce('Waiting actions cleared. Completed actions stay unchanged.');return;}
    if(command?.kind==='show-queue'){setQueueExpanded(true);setActivePanel('rook');announce(queue.state.items.length?queue.state.items.map((item,i)=>`${i+1}. ${item.text}`).join(' '):'There are no waiting actions.');return;}
    if(command?.kind==='resume-queue'){
      if(queueBlocked){announce(queueBlocked);return;}
      if(queue.state.editing){announce('Finish editing the queued idea first.');return;}
      if(!queue.state.items.length){announce('There are no waiting actions.');return;}
      queue.resume();announce('Resuming the queue. Each step uses what happens in the room.');return;
    }
    if (command?.kind === 'retry') { if (failedIdea) retryIdea(true); else announce('There is no failed idea waiting to retry.'); return; }
    if (!command) { voiceChoice.current=null; setWords(text); void ask(text, true); return; }
    if (command.kind === 'zoom-in' || command.kind === 'zoom-out' || command.kind === 'fit') { setCamera(c=>command.kind==='fit'?{zoom:1,x:50,y:50}:{...c,zoom:Math.max(1,Math.min(2,c.zoom+(command.kind==='zoom-in'?.25:-.25)))}); return; }
    if(command.kind==='pan'){setCamera(c=>({...c,x:Math.max(0,Math.min(100,c.x+(command.direction==='left'?-15:command.direction==='right'?15:0))),y:Math.max(0,Math.min(100,c.y+(command.direction==='up'?-15:command.direction==='down'?15:0)))}));return;}
    if (command.kind === 'stop') { voiceInterrupt(); setVoiceNotice('Stopped. Completed actions remain unchanged.'); return; }
    if (command.kind === 'end') { closeVoice(); setVoiceNotice('Microphone off. Use Start voice play when you want to return.'); return; }
    if (command.kind === 'room') { if (portraitPerson) closePortrait(); else setActivePanel(null); voiceChoice.current=null; setVoiceNotice('Back in the room.'); return; }
    if (command.kind === 'skip-intro') { introduction.close(); setVoiceNotice('Choose something in the room, or tell Tilly your own idea.'); return; }
    if (command.kind === 'intro') { introduction.open(); announce(introductionCopy('premise', true).text); return; }
    if (command.kind === 'next' || command.kind === 'back') {
      if (introduction.step !== null) {
        if (command.kind === 'back') introduction.previous(); else introduction.next();
        const next = introduction.step + (command.kind === 'next' ? 1 : -1);
        if (next >= 0 && next < 3) { const copy = introductionCopy(INTRODUCTION_STEPS[next], true); announce([copy.text, copy.control].filter(Boolean).join(' ')); }
        return;
      }
      const next = Math.max(0, Math.min(reading.current.pages.length - 1, reading.current.page + (command.kind === 'next' ? 1 : -1)));
      reading.current.page = next; const text = reading.current.pages[next];
      if (text) { setVoiceNotice(text); setSpokenCaption(text); void voice.say(text); }
      const panel = document.querySelector<HTMLElement>('[data-room-details]'); panel?.scrollBy({top:(command.kind === 'next' ? 1 : -1)*panel.clientHeight*.8}); return;
    }
    if (command.kind === 'repeat') { const copy = introduction.step === null ? null : introductionCopy(INTRODUCTION_STEPS[introduction.step],true); announce(copy ? [copy.text,copy.control].filter(Boolean).join(' ') : reading.current.pages[reading.current.page] || spokenCaption || result.join(' ') || message || (arrival ? arrival.lines.map(line => line.text).join(' ') + ' ' + arrival.hint : '') || 'Look around, then tell me what you want to try.'); return; }
    if (command.kind === 'inventory') { setActivePanel('things'); if (world) announce(visibleThings.filter(t=>t.kind==='object'&&t.place==='player').map(t=>`${characterName(t)}. ${itemCondition(world,t) ?? ''}`).join(' ') || 'Your satchel is empty.'); return; }
    if (command.kind === 'journal') { setActivePanel('journal'); if (world) announce([...world.agreements.filter(a=>a.status==='active').map(a=>PROMISES[a.condition]), ...(world.living?.debts.filter(d=>d.status==='active').map(d=>d.text) ?? [])].join('. ') || 'No active promises. Your full journal is here.'); return; }
    if (command.kind === 'details') { setShowLastOutcome(true); setActivePanel('rook'); announce(result.join(' ') || review?.proposal.reason || message || 'There is no earlier result to read yet.'); return; }
    if (command.kind === 'step') { const at = sceneControl.current?.position(); if (at) sceneControl.current?.walkTo({left:at.left+(command.direction==='left'?-1:command.direction==='right'?1:0)*command.amount*100,top:at.top+(command.direction==='up'?-1:command.direction==='down'?1:0)*command.amount*100}); return; }
    if ((command.kind === 'inspect' || command.kind === 'walk') && world) {
      const matches = voiceTargets(world, command.target);
      if (matches.length !== 1) {
        if (!matches.length && command.kind==='walk' && world.things.some(t=>t.kind==='person'&&[t.id,t.name.toLowerCase()].includes(command.target.toLowerCase()))) { voiceChoice.current=null; void ask(text,true); return; }
        voiceChoice.current=matches.length?{kind:command.kind,ids:matches.map(t=>t.id)}:null;
        if(matches.length)setActivePanel('things');
        announce(matches.length ? `Which one: ${matches.map(characterName).join(' or ')}?` : `I cannot identify “${command.target}” here. Name a person or object in this room.`); return;
      }
      voiceChoice.current=null;
      const target=matches[0]; setSelected(target.id);
      if (command.kind === 'inspect') { resetPortrait(); setActivePanel('inspect'); announce(`${characterName(target)}. ${restraintDescription(world,target) ?? target.description} ${itemCondition(world,target) ?? ''} ${world.swordCustody?.holder===target.id?swordCustodyDescription(world):''}`); }
      else { const from=sceneControl.current?.position(); const to=from && voiceWalkTarget(world,target,from); if(to)sceneControl.current?.walkTo(to); else announce('There is no clear route closer from here.'); }
    }
  }
  function startHandsFree() {
    queue.pause('Queue paused while you speak with Tilly.'); conversationMic.cancel(); dictation.cancel(); voice.stop(); voice.unlock();
    voiceMode.current=true; setSpokenEnabled(true); setVoiceOpen(false); setVoiceNotice(''); if (immersive) setActivePanel(null); void handsFree.start();
  }
  const cancelConversation = conversationMic.cancel, stopVoice = voice.stop, stopHandsFree=handsFree.stop;
  useEffect(() => { cancelConversationRef.current = cancelConversation; }, [cancelConversation]);
  useEffect(() => {
    if (conflict) { stopHandsFree(); voiceMode.current = false; cancelConversation(); stopVoice(); }
  }, [conflict, cancelConversation, stopVoice, stopHandsFree]);
  const pageHidden=useEffectEvent(()=>{if(document.hidden)queue.pause("Queue paused while you were away. Check the room before resuming.");if(document.hidden&&voiceMode.current){voiceMode.current=false;stop("");}});
  useEffect(() => {
    const hide = () => pageHidden();
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  function prepareTravel(destination: number) {
    if (!world || !save || conflict) return;
    const chosen = travelSelection(world, destination);
    if (!chosen.ok) { setMessage(chosen.reason); setActivePanel("travel"); return; }
    prepareManualAction(); setActivePanel("rook"); stop(""); setResult([]); setMessage(""); act({ proposal: chosen.proposal, snapshot: binding(save) });
  }
  function recoverTravel(destination: number) {
    if (!world || !save || conflict) return;
    const recovery=travelFeedback(world,destination).recovery;
    if (!recovery) { setMessage("That return is no longer available. Check the room first."); return; }
    prepareManualAction(); setActivePanel("rook"); stop(""); setResult([]); setMessage("");
    act({proposal:recovery.proposal,snapshot:binding(save)});
  }
  function walk(target: Point, from?: Point, miloFrom?: Point): WalkMotion | null {
    const latest = current.current;
    if (!latest || conflict) return null;
    try {
      const {motion,save:next} = walkingStep(latest, target, from, miloFrom);
      if (!persist(next)) return null;
      if (!busy) dismissVoice(); else setVoiceOpen(false);
      setMoment(null);
      return motion;
    } catch { return null; }
  }
  function restart() { setOpeningRemark(null); setResumingOpening(false); queue.clear(); closeVoice(); setSpokenCaption(""); dictation.cancel(); setActivePanel(null); stop(""); if (persist((campaign ? newCampaignSave() : opening ? newOpeningSave() : heart ? newHeartSave() : deeper ? newDeeperSave() : expanded ? newExpandedSave() : sidePractice ? newSideSave() : newLivingSave()))) { setMoment(null); setReview(null); setWords(""); setResult([]); setSelected(null); setConfirmReset(false); setExtraDictation(""); setConversation(emptyConversation()); setMemoryDraft(""); setMemoryNotice(""); setEditingNote(null); setContinuation(null); setContinuationNotice(""); } }
  function continueExisting() {
    if (opening || !longer || !continuation || !save || save.entries.length || save.origin || conflict || !canSave.current) return;
    try {
      const raw=localStorage.getItem(continuation.key);
      if (!raw) throw new Error("That earlier journey is no longer on this device.");
      const next=(heart?continueHeartSave:continueDeeperSave)(JSON.parse(raw) as Save);
      if (persist(next)) { queue.clear(); setContinuation(null); setSelected(null); setReview(null); setResult([]); setContinuationNotice("Your earlier journey is copied here. The original remains untouched."); }
    } catch(error) { setMessage(error instanceof Error ? error.message : "The earlier journey could not be copied."); }
  }
  function addDiscoveryPaths() {
    if (busy || conflict || !canSave.current || !storedRaw.current) return;
    try {
      const expanded = commitDiscoveryAdoption(localStorage, saveKey, storedRaw.current);
      storedRaw.current = expanded.raw; current.current = expanded.save; setJourney({ save: expanded.save });
      queue.clear(); closeVoice(); dictation.cancel(); stop(""); setReview(null); setResult([]); setMoment(null); setSelected(null); setWords(""); setConversation(emptyConversation());
      setContinuationNotice("The new paths are part of this same journey. Your exact earlier copy is kept in Saved games backups. Return to the Watch Room to explore its stairs, weak wall and stone mouth.");
      setActivePanel("travel");
    } catch (error) { setContinuationNotice(error instanceof Error ? error.message : "The earlier copy could not be kept safely. Your journey is unchanged."); }
  }
  function returnToDungeon() {
    if(conflict||!canSave.current||!storedRaw.current)return;
    try {
      const reopened=commitSurfaceReturn(localStorage,saveKey,storedRaw.current);
      storedRaw.current=reopened.raw;current.current=reopened.save;setJourney({ save: reopened.save });
      queue.clear();closeVoice();dictation.cancel();stop("");setReview(null);setResult([]);setMoment(null);setSelected(null);setWords("");setConversation(emptyConversation());
      setContinuationNotice("You are back at your saved exit. Your completed ending is kept separately on this device; your earlier choices still stand.");
      setActivePanel("travel");
      if(!mobile)requestAnimationFrame(()=>document.querySelector('[aria-label="Travel between rooms"]')?.scrollIntoView({block:"center"}));
    } catch(error) { setContinuationNotice(error instanceof Error?error.message:"This browser could not keep your completed ending safely. Nothing was reset; try freeing storage or download your journey."); }
  }
  const playbackPending=!!moment && moment.room===world?.room && moment.id!==finishedMoment;
  const queueBlocked=conflict?'Reload the updated room first.':review?'Answer Tilly’s question first.':failedIdea?'Retry or change the interrupted idea first.':world&&(world.won||journeyLost(world)||world.turn>=turnLimit(world))?'This journey has ended.':null;
  const dispatchQueued=useEffectEvent(()=>{
    if(!world||!save||request.current.controller||document.hidden||voice.active||handsFree.status==='hearing'||handsFree.status==='transcribing'||handsFree.status==='permission'||dictation.active||conversationMic.active||queueBlocked||playbackPending||busy)return;
    if(save.entries.length+(save.archive?.events.length??0)>=MAX_JOURNAL_EVENTS){queue.pause(JOURNAL_FULL);return;}
    const head=queue.peek();if(!head)return;
    if(head.selected&&!here(world).some(t=>t.id===head.selected)){queue.pause("The person or object you meant is no longer here. Edit or remove that queued idea.");return;}
    const item=queue.take();if(!item)return;
    setWords(item.text);
    void ask(item.text,voiceMode.current,{selected:item.selected,turns:[]},true);
  });
  useEffect(()=>{
    if(!queue.state.items.length||queue.state.paused||queue.state.editing||queueBlocked||busy||playbackPending)return;
    const timer=setTimeout(()=>dispatchQueued(),0);
    return ()=>clearTimeout(timer);
  },[queue.state,queueBlocked,busy,playbackPending,save,dictation.active,conversationMic.active,voice.active,handsFree.status]);
  if (!world) return <main className={styles.page}><p>Opening your expedition…</p></main>;
  const earlierSaveNotice = campaign && world.turn === 0 && savedGames && !savedGames.campaign && hasEarlierSavedGames(savedGames) ? "Your earlier progress is safe. Find it in Saved games in Help." : "";
  const room = roomDefinition(world.room);
  const campaignGoal = campaignRoomGoal(world);
  const discoveryAnimal = inspected && discoveryAnimals.has(inspected.id);
  const discoveryPlace = Boolean(world.discovery && world.room >= 12 && world.room <= 15);
  const readProposal = inspected ? discoveryReadProposal(world, inspected.id) ?? campaignReadProposal(world, inspected.id) : null;
  const story = campaignRoomStory(world) ?? openingRoomStory(world) ?? chapterRoomStory(world) ?? (deeperJourney(world) && world.room===3 ? DEEP_ECHO_STORY : room.story);
  const available = visibleThings;
  const pendingOpeningWarning = openingPendingWarning(world);
  const goalNote = openingGoalNote(world);
  const advice = campaign || opening && world.room <= 1 ? [] : livingAdvice(world);
  const startingIdeas = chapterStartingIdeas(world) ?? [room.example, ...(world.room === 0 ? exampleWords : [])].filter(line => !line.startsWith("Soak") || available.some(t => (t.water ?? 0) > 0) && available.some(t => t.id === "cloth"));
  const ideaReference = failedIdea ? failedIdea.context.selected : selected;
  const clarificationReference = available.find(t => t.id === conversation.turns.at(-1)?.selected);
  const connections = roomConnections(world).map(connection => ({...connection, feedback: travelFeedback(world, connection.destination)}));
  const passageRoutes = inspected ? connections.filter(connection => connection.door === inspected.id) : [];

  const engaged = opponents(world);
  const currentOpponent = engaged[0];
  const battleActions = !campaign && engaged.length > 0 && !journeyLost(world) ? <div className={styles.combatChoices}><button onClick={() => prepareCombat("strike", opponents(world)[0].id)} disabled={conflict || Boolean(world.swordCustody) && !equippedSwordAvailable(world)}>Strike</button><button onClick={() => prepareCombat("defend")} disabled={conflict || Boolean(world.swordCustody) && !equippedSwordAvailable(world)}>Guard</button><button onClick={() => prepareCombat("disarm", opponents(world)[0].id)} disabled={conflict || Boolean(world.swordCustody) && !equippedSwordAvailable(world) || world.combat?.disarmed.includes(opponents(world)[0].id)}>Disarm</button><button onClick={() => prepareCombat("retreat")} disabled={conflict}>Retreat</button></div> : null;
  const pendingReports = world.reports.filter(r => r.status === "pending");
  const reminderReports = world.room === 2 && world.courier ? pendingReports.filter(r=>!r.physical) : pendingReports;
  const owedKey = world.agreements.some(a => a.status === "active" && a.condition === "return-key" && a.borrowed);
  function noteAction(kind: "remember" | "forget", target = "", text = "", goal = false) {
    if(!save || busy || request.current.controller || conflict)return;
    const replacing = goal ? target : editingNote;
    const committed = act({snapshot:binding(save),proposal:{status:"ready",garyDecision:"none",agreements:[],understanding:kind==="remember"?"Remember my preference.":"Forget this preference.",assumption:"",reason:"",risk:"safe",effects:[...(kind==="remember"&&replacing?[{kind:"forget" as const,target:replacing,text:"",tag:"quiet" as const,enabled:false,place:"player" as const,name:"",traits:[],materials:[]}]:[]),{kind,target,text,tag:"quiet",enabled:false,place:"player",name:"",traits:[],materials:[]}]}}, true);
    if (committed) { if(goal)setMemoryNotice(kind === "forget" ? "Your goal was cleared." : "Your goal was saved.");else {setMemoryDraft("");setEditingNote(null);} }
  }
  const reserveView = world.room === 3 || world.visited.includes(3) ? echoReserveView(world) : undefined;
  const inspection = <>{inspected && <div className={styles.inspected} aria-live={portraitPerson ? undefined : "polite"}>{inspected.kind === "person" && !portraitPerson && <JourneyPortrait person={inspected} />}{inspected.water !== undefined && <WaterJugArtwork className={styles.itemPortrait} label={characterName(inspected)} />}{isMountedTorch(inspected) && <WallTorchArtwork lit={inspected.tags.includes("burning")} className={styles.itemPortrait} label={characterName(inspected)} />}{(inspected.id===room.door || inspected.id==='supply-hatch') && <div className={styles.itemPortrait}>{inspected.id==='stores-door' && world.living?<LoadingRampArtwork world={world}/>:<GateArtwork thing={inspected} label={characterName(inspected)}/>}</div>}{inspected.kind === "object" && inspected.water === undefined && !isMountedTorch(inspected) && ![room.door,"conduit","supply-hatch"].includes(inspected.id) && <div className={styles.itemPortrait} role="img" aria-label={characterName(inspected)}><LoosePropArt thing={inspected} world={world} /></div>}{!portraitPerson && <h3>{characterName(inspected)}</h3>}{world.swordCustody?.holder===inspected.id&&<p>{swordCustodyDescription(world)}</p>}{!campaign && inspected.id === "milo" && inspected.tags.includes("bound") && <button onClick={() => idea(releaseMiloIdea(world, inspected))}>Free Milo</button>}<p>{restraintDescription(world,inspected) ?? reportDescription(world,inspected.id) ?? chapterDescription(world,inspected) ?? (inspected.id === "supply-key" ? "Opens the supply hatch into the Supply Alcove. It is not Gary’s key and is not used up when you unlock the hatch." : inspected.id === "hammer" && world.living?.gifts?.hammer ? "A sturdy spare hammer for leverage, striking and construction." : inspected.id === "supply-hatch" && inspected.tags.includes("open") ? "The hatch is open. The Supply Alcove is an optional detour with a passage back to these stores." : inspected.description)}</p>
    <PassageTravel routes={passageRoutes} conflict={conflict} onTravel={prepareTravel} onRecover={recoverTravel} />
    {campaign && !currentOpponent && <InspectedActions world={world} thingId={inspected.id} title={portraitPerson ? "Actions" : undefined} disabled={busy || dictation.active || conflict} onAction={takeQuickAction} />}{readProposal && <button disabled={busy || conflict} onClick={() => readSource(inspected.id)}>Read and keep in journal · no turn</button>}<CampaignKnowledge world={world} source={inspected.id} />{discoveryKnowledge(world, inspected.id).map(line => <p key={line}>{line}</p>)}{openingInspection(world,inspected.id).map(line=><p key={line}>{line}</p>)}{inspected.id === ECHO_WATER_ID && reserveView && <p>{reserveView.detail}</p>}<NpcMotiveView world={world} id={inspected.id} onAccept={acceptThankYou} disabled={busy || conflict} />{fetchable && <button disabled={busy || conflict} onClick={() => helperAction("bring",inspected.id)}>Ask Milo to bring this</button>}{holdable && <button disabled={busy || conflict} onClick={() => helperAction("hold",inspected.id)}>Ask Milo to hold the gate with this</button>}{sluiceHoldable && <button disabled={busy || conflict} onClick={() => helperAction("hold",inspected.id,"works-sluice")}>Ask Milo to hold the sluice with this</button>}{inspected.id === "milo" && canFollow(world) && <button disabled={busy || conflict} onClick={() => helperAction(following(world) ? "stay" : "follow")}>{following(world) ? "Milo, wait here" : "Milo, follow me"}</button>}{!portraitPerson && inspected.id === "milo" && !world.won && !journeyLost(world) && <button onClick={() => idea("Ask Milo what his map tells us about this room and the route ahead.")}>Ask Milo about the route</button>}{inspected.id === "kevin" && world.living && <button onClick={() => idea("Ask Kevin to dress my wounds with his remaining bandages.")}>Ask for bandages</button>}{inspected.kind === "person" && <><p className={styles.healthText}>{vitality(world, inspected.id).health}/{vitality(world, inspected.id).max} health{combatStatus(world, inspected.id) && ` · ${combatStatus(world, inspected.id)}`}</p>{!["player", "milo"].includes(inspected.id) && !subdued(world, inspected.id) && !journeyLost(world) && !world.won && <div className={styles.contextActions}><button onClick={() => idea(portraitPerson ? "" : discoveryAnimal ? `Approach ${characterName(inspected)} quietly and watch how the animal reacts.` : `Ask ${characterName(inspected)} what matters to them and listen to their answer.`)}>{portraitPerson ? "Try a different action" : `${discoveryAnimal ? "Approach" : "Talk to"} ${characterName(inspected)}`}</button><button onClick={() => idea(`Offer ${characterName(inspected)} `)}>Give something</button>{!portraitPerson && inspected.id === "kevin" && <button onClick={() => idea("Ask Kevin for his spare supplies and advice for the next room.")}>Ask about supplies</button>}<button onClick={() => prepareCombat("strike", inspected.id)} disabled={conflict || Boolean(world.swordCustody) && !equippedSwordAvailable(world)}>Attack {characterName(inspected)}</button><small>{inspected.id === "echo" ? "Echo hits for 6 damage. Guard creates an opening; disarm weakens his blows." : "Attacking starts a fight. They can strike back."}</small></div>}</>}<p><b>Now:</b> {sceneLocation(world, inspected)} · {inspected.tags.map(tag => tag === "bound" ? restraintLabel(world, inspected).toLowerCase() : tag).join(", ") || "No special condition"}</p>{itemCondition(world, inspected) && <p>{itemCondition(world, inspected)}</p>}{connectedThings(world, inspected.id).length > 0 && <div className={styles.connectedInspection} aria-label="Connected materials and objects">{connectedThings(world, inspected.id).map(t => <button key={t.id} onClick={() => selectThing(t.id)}>Inspect {characterName(t)}</button>)}</div>}{inspected.id === "gary" && <p>{relationship(world)} {world.garyPermission ? "He is letting you borrow the key and use the gate." : "You have no agreement for his help."}</p>}{mobile && !portraitPerson && <button onClick={() => { const combined = [words.trim(), characterName(inspected)].filter(Boolean).join(" "); if (combined.length <= 1000) { edit(combined); navigate("rook"); } else setMessage("Your draft is full. Shorten it before adding a reference."); }} disabled={Boolean(review) || busy || words.length + characterName(inspected).length + 1 > 1000}>Use in my idea</button>}</div>}</>;
  const belongings = <><div className={styles.objects}><h2>What you can work with</h2><p className={styles.small}>Only carried belongings follow you. Everything else stays here until you return.</p><div className={styles.objectButtons}>{available.filter(t => t.kind === "object").map(t => <button key={t.id} onClick={() => selectThing(t.id)} aria-pressed={selected === t.id}><b>{characterName(t)}</b><small>{t.position ? sceneLocation(world,t) : isMountedTorch(t) ? "Back wall" : placeName(t.place)}{t.tags.filter(tag => ["open", "burning", "wet", "broken", "quiet"].includes(tag)).map(tag => ` · ${tag}`)}</small>{itemCondition(world, t) && <small>{itemCondition(world, t)}</small>}</button>)}</div>

        </div></>;
  const outcomeReceipt = result.length ? characterDialogue(visibleOutcome(world,result)) : "";
  const ended = world.won || journeyLost(world);
  const showWriting = () => {
    if (immersive || mobile) navigate("rook");
    else if (ended) panel.current?.focus();
    else document.getElementById("journey-words")?.focus();
  };
  const campaignStatus = campaign && <CampaignStatus
    goal={ended ? (world.won ? "Your choices decide how this story closes." : "Your journal tells the story of this attempt.") : campaignGoal || currentGoal(world)}
    onWrite={showWriting}
    onStop={() => stop()}
    pending={busy}
    combat={currentOpponent && !ended && <InspectedActions world={world} thingId={currentOpponent.id}
      title="Combat moves" onAction={takeQuickAction} disabled={busy || dictation.active || conflict}>
      <p>{characterName(currentOpponent)} · {vitality(world, currentOpponent.id).health}/{vitality(world, currentOpponent.id).max} HP<br />
        You · {vitality(world, "player").health}/{vitality(world, "player").max} HP</p>
    </InspectedActions>}
    receipt={memoryNotice || (!immersive && quickActionOutcome ? outcomeReceipt : undefined)}
    reaction={result.length > 0 && quickActionOutcome && openingRemark && !outcomeReceipt.includes(openingRemark.split(": ").at(-1) ?? "") ? openingRemark : undefined}
    onEnding={ended ? showWriting : undefined}
  />;
  const attempt = <><div ref={panel} tabIndex={-1} className={`${styles.panel}${review ? ` ${styles.clarificationPanel}` : ""}`}>
          {pendingOpeningWarning && <p className={styles.openingInlineWarning}>{pendingOpeningWarning}</p>}
          {mobile && !review && !busy && battleActions && <section className={styles.combatPanel} aria-label="Combat moves"><b>You: {vitality(world, "player").health}/{vitality(world, "player").max} health · Fighting {opponents(world).map(t => characterName(t)).join(", ")}</b>{battleActions}<p className={styles.small}>Choose a move, or tell Tilly another idea. Enemies respond when you act.</p></section>}
          {result.length > 0 && <section className={styles.attemptOutcome} aria-label="Latest result">
            <div role={mobile ? undefined : "status"} aria-atomic="true"><p className={styles.eyebrow}>{result[0] === "Tilly replies." ? "TILLY’S REPLY" : "WHAT ACTUALLY HAPPENED"}</p><p>{outcomeReceipt}</p></div>
            <details className={styles.result} open={showLastOutcome} onToggle={event=>setShowLastOutcome(event.currentTarget.open)}><summary>Last outcome</summary><div>{result.map((line, i) => <p key={i}>{characterDialogue(line)}</p>)}</div></details>
          </section>}
          {journeyLost(world) ? <>{campaign ? <CampaignFinale world={world} /> : <><p className={styles.eyebrow}>JOURNEY ENDED</p><h2>{vitality(world, "player").health === 0 ? "You fell in the dungeon." : "Milo did not make it out."}</h2><p>Your journal is kept. Try another approach with what you learned.</p></>}{confirmReset ? <><p>Replace only this {learning ? "practice" : "journey"}?</p><button onClick={restart}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</> : world.won ? <>{replay && <JourneyEndingView world={world} memory={replay.memory} onJournal={() => { setFullHistoryRequest(n => n + 1); if (mobile) navigate("journal"); }} />}{learning && <Link href="/living-dungeon">Play Living Dungeon →</Link>}</>
          : review ? <section className={styles.clarification} aria-label="Clarify your idea">
            <p className={styles.eyebrow}>NOTHING HAS HAPPENED</p><h2>One thing to work out.</h2>
            <p id="journey-clarification-question" className={styles.clarificationQuestion}>{review.proposal.status === "clarify" ? review.proposal.reason : checkProposal(world, review.proposal).reason}</p>
            <label htmlFor="journey-words">Your answer</label>
            <textarea id="journey-words" aria-label="Your answer. Describe your action and what you hope it will do." aria-describedby="journey-clarification-question" onKeyDown={submitPromptOnEnter} enterKeyHint="send" value={words} onChange={e=>setWords(e.target.value)} maxLength={1000} rows={2} placeholder="Answer Tilly’s question in a few words." disabled={conflict}/>
            <div className={styles.clarificationActions}>
              <button className={styles.primary} disabled={!words.trim()||conflict} onClick={()=>void ask()}>Try this</button>
              <button onClick={() => { setReview(null);setWords(value=>value.trim()?value:conversation.turns.at(-1)?.attempt ?? "");setConversation(emptyConversation()); requestAnimationFrame(() => document.getElementById("journey-words")?.focus()); }}>Change my approach</button>
            </div>
            <details className={styles.clarificationContext}>
              <summary>What Tilly understood</summary>
              <p>{review.proposal.understanding}</p>
              {review.proposal.assumption && <p><b>I’m assuming:</b> {review.proposal.assumption}</p>}
              <p className={styles.small}>Your request: {conversation.turns.at(-1)?.attempt}</p>
              {(clarificationReference || inspected) && <p className={styles.small}>{clarificationReference && <span>You were pointing to {clarificationReference.name}.</span>}{inspected && inspected.id !== clarificationReference?.id && <> <span>Selected now: {characterName(inspected)}.</span></>}</p>}
            </details>
          </section>
          : busy ? <><p className={styles.eyebrow}>YOUR IDEA</p><p>{words}</p><p role="status">Tilly is considering your idea…</p><button onClick={() => stop()}>Stop waiting</button></> : failedIdea ? <>
            <h2>No reply this time</h2><p role="alert" className={styles.notice}>{failedIdea.message}</p>
            <button className={styles.primary} disabled={dictation.active || conflict || world.turn >= turnLimit(world) || ideaRetryIn > 0} onClick={() => retryIdea()}>{ideaRetryIn > 0 ? `Retry in ${ideaRetryIn}s` : "Retry this idea"}</button>
            {ideaReference && available.some(t => t.id === ideaReference) && <p className={styles.reference}>About {available.find(t => t.id === ideaReference)!.name} <button onClick={() => { setFailedIdea(null); setSelected(null); }} aria-label="Clear selected reference">×</button></p>}
            <label htmlFor="journey-words">Describe your action and what you hope it will do.</label>
            <textarea id="journey-words" onKeyDown={submitPromptOnEnter} enterKeyHint="send" value={words} maxLength={1000} onChange={e => edit(e.target.value)} rows={2} disabled={conflict} />
            <p className={styles.small}>Retry keeps the same idea and who you meant. Edit to change it.</p>
          </> : <><h2>What do you try?</h2><label htmlFor="journey-words">Describe your action and what you hope it will do.</label>{ideaReference && available.some(t => t.id === ideaReference) && <p className={styles.reference}>About {available.find(t => t.id === ideaReference)!.name} <button onClick={() => { setFailedIdea(null); setSelected(null); }} aria-label="Clear selected reference">×</button></p>}<textarea id="journey-words" onKeyDown={submitPromptOnEnter} enterKeyHint="send" value={words} maxLength={1000} onChange={e => edit(e.target.value)} placeholder={writingInPortrait && inspected ? `What do you want to try with ${characterName(inspected)}?` : startingIdeas[0]} rows={3} disabled={dictation.active || conflict || world.turn >= turnLimit(world)} />
            {busy ? <><p role="status">Tilly is considering your idea…</p><button onClick={() => stop()}>Stop waiting</button></> : <button className={styles.primary} disabled={dictation.active || !words.trim() || conflict || world.turn >= turnLimit(world)} onClick={() => void ask()}>Try this</button>}
            <div className={styles.voiceControls}>

              {dictation.status === "idle" ? <button onClick={beginDictation} disabled={busy || Boolean(extraDictation) || conflict || world.turn >= turnLimit(world)}>🎙 Dictate your idea</button> : <><p role="status">{dictation.status === "permission" ? "Allow microphone access to begin…" : dictation.status === "recording" ? `Listening · ${dictation.seconds}s / 60s` : "Turning your voice into text…"}</p>{dictation.status === "recording" && <button className={styles.primary} onClick={dictation.stop}>Stop and transcribe</button>}<button onClick={dictation.cancel}>Cancel dictation</button></>}

              {dictation.error && <p role="alert" className={styles.notice}>{dictation.error}</p>}{dictation.canRetry && <button onClick={dictation.retry} disabled={dictation.retryIn > 0}>{dictation.retryIn ? `Retry in ${dictation.retryIn}s` : "Retry sending recording"}</button>}
              {extraDictation && <div className={styles.notice}><p>Your draft is full. Your new dictation is kept here so you can choose what to use:</p><p>{extraDictation}</p><button onClick={() => { edit(extraDictation); setExtraDictation(""); }}>Replace draft with dictation</button><button onClick={() => setExtraDictation("")}>Keep original draft</button></div>}
            </div><p className={styles.small}>“Try this” sends your idea to Tilly. You can give several steps at once; they queue in order. She asks when something is unclear.</p><details className={styles.privacy}><summary>What is sent and saved?</summary><p>Your words, room, carried belongings and earlier outcomes go to OpenAI when you ask. Interpretations, outcomes and dialogue are saved on this device and inform the next answer. Raw audio is not stored in the game.</p></details>

            {world.turn >= turnLimit(world) && <p>This expedition has reached 120 attempts. Start again to explore another approach.</p>}
            <details className={styles.examples}><summary>Need a starting idea?</summary><p>These fill the box. Edit them or write something entirely different.</p>{startingIdeas.map(line => <button key={line} disabled={dictation.active} onClick={() => { edit(line); if(mobile) requestAnimationFrame(() => document.getElementById("journey-words")?.scrollIntoView({block:"center"})); }}>{line}</button>)}</details></>}
          {!world.won&&!journeyLost(world)&&<ActionQueue expanded={queueExpanded} onExpanded={setQueueExpanded} queue={queue} mobile={mobile} busy={busy} selected={selected} reference={inspected?.name??''} blocked={queueBlocked}/>}
          {message && <p role="status" className={styles.notice}>{message}</p>}

        </div></>;
  const discoveryOffer = campaign && !world.discovery && !world.won && !journeyLost(world) && <section aria-label="Add new paths"><h2>More ways out</h2><p>Add the stairs, password chest, river and hidden court to this journey. Your earlier choices stay intact, and an exact earlier copy is kept before adding anything.</p><button disabled={busy || conflict || Boolean(storageNotice)} onClick={addDiscoveryPaths}>Explore new paths</button></section>;
  const travel = <>{discoveryOffer}{message && <p role="status" className={styles.notice}>{message}</p>}{canReturnFromSurface(world)&&<section><p>This ending is saved. You can return with your belongings and earlier choices.</p><button disabled={conflict||Boolean(storageNotice)} onClick={returnToDungeon}>Return to {room.name}</button></section>}{longer&&!opening&&continuation&&!save?.origin&&!save?.entries.length&&!conflict&&<button onClick={continueExisting}>{heart?"Continue from the Old Lift":"Continue from Echo"}</button>}{!world.won && !journeyLost(world) && <section className={styles.travel} aria-label="Travel between rooms">
    {!mobile && <p className={styles.eyebrow}>{world.room===5?"OPTIONAL DETOUR · RETURN THE WAY YOU CAME":"TAKE YOUR CHOICES WITH YOU"}</p>}
    <h2>{world.room===5?"Back to Kevin’s stores":deeperJourney(world)&&world.room===3?"Leave now or explore below":world.room===3?"The way to the surface":deeperJourney(world)&&world.room===8?heartJourney(world)?"Go home or explore the Heart":"The lift and the way home":"Beyond this room"}</h2>
    {sideTrip(world)&&world.room===1&&<p>The supply alcove is optional. Its hatch is separate from the loading ramp to the archive. Ask Kevin about his key, try a tool, or skip the detour.</p>}
    {connections.map((c,i)=><div key={c.destination} className={styles.travelRoute} role="group" aria-label={`Travel to ${destinationName(c.destination)}`}>
      {c.feedback.recovery ? <div className={styles.travelRecovery}>
        <button disabled={conflict} onClick={()=>recoverTravel(c.destination)} aria-describedby={`travel-risk-${c.destination}`}><span>{c.feedback.recovery.label}</span><small>{c.feedback.recovery.chance}% chance · {c.feedback.recovery.turns} turns if completed</small></button>
        <p id={`travel-risk-${c.destination}`} className={styles.small}>A failed step stops the plan.</p>
        <details><summary>Return details</summary><p>{c.feedback.blocked}</p><p>{c.feedback.recovery.detail}</p></details>
      </div> : c.feedback.blocked ? <p id={`travel-note-${c.destination}`} className={styles.small}>{c.feedback.blocked}</p> : c.feedback.brokenPromises.length > 0 && <div id={`travel-note-${c.destination}`} className={styles.travelConsequence} role="note"><b>{c.feedback.brokenPromises.length === 1 ? "Leaving now breaks a promise" : "Leaving now breaks these promises"}</b><ul>{c.feedback.brokenPromises.map((text,index)=><li key={index}>{text}</li>)}</ul></div>}
      {c.feedback.opensDoor && <p className={styles.small}>{travelsAlone(world) ? "You open the passage, then walk through alone." : "You open the passage, then walk through with Milo."}</p>}
      {!c.feedback.recovery && <button onClick={()=>prepareTravel(c.destination)} disabled={conflict} aria-describedby={c.feedback.blocked || c.feedback.brokenPromises.length ? `travel-note-${c.destination}` : undefined}>{c.optional && c.destination === 5 ? "Visit the supply alcove" : c.destination===4 ? deeperJourney(world) ? "Leave for the surface · finish this journey" : "Leave for the surface" : deeperJourney(world) ? `${world.visited.includes(c.destination)?"Return to":"Explore"} ${destinationName(c.destination)}` : world.room===5||i>0 ? `Return to ${destinationName(c.destination)}` : `Go to ${destinationName(c.destination)}`}</button>}
    </div>)}
    {sideTrip(world)&&world.room===1&&<p className={styles.small}>{world.visited.includes(5)?"You have visited the alcove. Anything left there is still there.":"The alcove has a few spare materials. You decide whether they are worth a visit."}</p>}
    {alcoveSupplies(world).length>0 && <details aria-label="What the detour changed"><summary>What the detour changed</summary><ul>{alcoveSupplies(world).map(item=><li key={item.id}><b>{item.name}</b> · {item.status}</li>)}</ul></details>}
    {advice.map(line=><p key={line}>{line}</p>)}<p className={styles.small}>Travel advances time. Carried belongings come with you.</p>
    {mobile && <details className={styles.small}><summary>Places you have reached</summary><ol className={styles.roomTrail} aria-label="Your journey">{world.visited.map(index => <li key={index} aria-current={world.room === index ? "step" : undefined}>{roomDefinition(index).name}</li>)}</ol></details>}
  </section>}</>;
  const journal = <section aria-label="Your journey record"><CampaignKnowledge world={world} />{world.discovery && <section aria-label="Clues you have read"><h2>Clues you have read</h2>{discoveryKnowledge(world).map(line => <p key={line}>{line}</p>)}{world.discovery.crown && <p>The court recognises you as guest {world.discovery.crown}.</p>}</section>}{world.living && <section className={styles.memories} aria-label="Tilly’s lasting memories"><h2>What Tilly keeps in mind</h2><p>Preferences guide Tilly. They do not rewrite what happened.</p>{opening && <OpeningGoal key={`${world.runId}:${openingSavedGoal(world) ?? ""}`} goal={openingSavedGoal(world)} disabled={busy || conflict} onSave={goal=>noteAction("remember",goalNote?.id ?? "",`My goal: ${goal}`,true)} onClear={()=>goalNote && noteAction("forget",goalNote.id,"",true)} />}{world.living.updates?.map((note,i)=><p key={i} className={styles.small}>{note}</p>)}{world.living.notes.filter(n=>!opening || n.id !== goalNote?.id).map(n=><div key={n.id}><p>{n.text}</p><button disabled={busy||conflict} onClick={()=>{setEditingNote(n.id);setMemoryDraft(n.text);document.getElementById("memory-note")?.focus();}}>Correct this note</button><button disabled={busy||conflict} onClick={()=>noteAction("forget",n.id)}>Forget this note</button></div>)}<label htmlFor="memory-note">A preference or correction</label><input id="memory-note" value={memoryDraft} maxLength={240} onChange={e=>setMemoryDraft(e.target.value)} placeholder="Avoid fire; I want to spare the guards."/><button onClick={()=>noteAction("remember","",memoryDraft)} disabled={!memoryDraft.trim()||busy||conflict}>{editingNote?"Save correction · no turn":"Remember this · no turn"}</button>{editingNote&&<button onClick={()=>{setEditingNote(null);setMemoryDraft("");}}>Cancel correction</button>}{memoryNotice&&<p role="status">{memoryNotice}</p>}{busy&&<p className={styles.small}>You can change memories when Tilly finishes this idea.</p>}{world.living.debts.length>0&&<><h3>Promises to people</h3><p className={styles.small}>Released means the person ended that obligation. Earlier broken promises remain in your history.</p>{world.living.debts.map(d=><p key={d.id}><b>{d.status === "released" ? "Released by agreement" : d.status}</b> · {d.text}</p>)}</>}</section>}<p className={styles.small}>Your belongings, promises and actual outcomes travel with you.</p>{(world.room === 2 || world.room === 3 || world.reports.length > 0) && <section className={styles.reports} aria-label="What Echo knows"><p className={styles.eyebrow}>THE DUNGEON LISTENS</p><h2>What Echo knows</h2>{!echoKnowledge(world).length ? <p>No report has reached Echo.</p> : <ul>{echoKnowledge(world).map(k => <li key={k}>{k === "fire" ? reserveView?.detail ?? (world.echoReserve ? "Fire: a report reached Echo. His response has not been seen yet." : "Fire: Echo is prepared for smoke. Smoke gives no extra cover against Echo.") : k === "construction" ? "Construction: Echo is prepared for screens. A carried barrier gives no extra cover against Echo." : k === "violence" ? "Combat: strikes and disarms against Echo are 15 percentage points harder." : k === "restraint" ? "Restraints: binding Echo is 15 percentage points harder." : "Theft: taking Echo’s belongings is 15 percentage points harder."}</li>)}</ul>}{world.reports.map(r => <p key={r.id}><b>{reportStatus(world,r)}</b> · {r.detail}</p>)}{world.room === 2 && <p className={styles.small}>Close the conduit or win the witness’s cooperation to stop undelivered reports. Delivered reports remain known.</p>}</section>}
        {world.agreements.length > 0 && <section className={styles.promises} aria-label="Your promises to Gary"><p className={styles.eyebrow}>GARY REMEMBERS</p><h2>Your word matters.</h2><p>{relationship(world)}</p><p>{world.garyPermission ? "Gary’s permission still applies at his gate." : "Gary is not offering his help."}</p><ul>{world.agreements.map(a => <li key={a.id}><b>{a.status === "active" ? "Still owed" : a.status === "kept" ? "Kept" : a.status === "released" ? "Released by agreement" : "Broken"}</b><span>{PROMISES[a.condition]}</span>{a.status === "active" && a.condition === "return-key" && <small>{a.borrowed ? "The key must go back before leaving the Watch Room." : "This becomes due when you borrow the key."}</small>}</li>)}</ul></section>}
        {replay && <JournalMemoryView memory={replay.memory} fullHistoryRequest={fullHistoryRequest}/>}</section>;
  const health = <section className={styles.combatHud} aria-label="Your health and combat">
          <div><b>You: {vitality(world, "player").health}/{vitality(world, "player").max} health</b><span>{journeyLost(world) ? "Journey ended" : opponents(world).length ? `Fighting ${opponents(world).map(t => characterName(t)).join(", ")}` : !swordHeldByPlayer(world) ? "Unarmed" : world.swordSheathed ? "Sword sheathed" : "Sword equipped"}</span></div>
          {!mobile && opponents(world).length > 0 && !journeyLost(world) && <><p>Enemies respond when you act. Walking is free but does not end the fight.</p>{battleActions}</>}
        </section>;
  const roomFeedback = <>
    {rampChoice&&<aside className={styles.notice}><b>{rampChoice.title}</b>{rampChoice.lines.map(line=><p key={line}>{line}</p>)}{rampChoice.statedGoal&&<p>Your stated goal: {rampChoice.statedGoal}</p>}<button onClick={()=>setRampChoice(null)}>Dismiss transition reminder</button></aside>}
          {sidePractice && world.turn===0 && <p className={styles.roomHint}>Separate practice: you and a free Milo start in Kevin’s stores. Try the supply hatch on the left, or continue toward the archive.</p>}

          {(reminderReports.length > 0 || owedKey) && <button className={styles.consequenceBadge} onClick={() => navigate("journal")}>{reminderReports.length > 0 && `Report: ${reportStatus(world,reminderReports[0])}`}{reminderReports.length > 0 && owedKey && " · "}{owedKey && "Gary’s key is still owed"}</button>}
          {result.length === 0 && (learning && !sidePractice ? <button className={styles.practiceHint} aria-label="Practice help" onClick={() => { setGuideOpen(true); navigate("menu"); }}>{practiceHint(world, Boolean(selected), Boolean(review))}<small>How it works →</small></button> : <p className={styles.roomHint}>Tap someone or something to look closer.</p>)}
        </>;
  const menu = <><VoicePlayHelp open={voiceHelpOpen} onOpenChange={setVoiceHelpOpen} issue={handsFree.issue} onStart={startHandsFree} />
    <SoundControls sound={sound} />{discoveryOffer}
    {earlierSaveNotice && <p aria-label="Earlier saved progress">Your earlier progress is safe in <Link href="/living-dungeon/journeys">Saved games</Link>. Open it to continue or see recovery options.</p>}
    <label><input type="checkbox" checked={rampPrototype} onChange={e=>{setRampPrototype(e.target.checked);if(!e.target.checked)setRampChoice(null);try{seenRampChoices.current=JSON.parse(localStorage.getItem("delveworn-ramp-prototype-seen-v1")||"[]");}catch{seenRampChoices.current=[];}}}/> Try the optional Kevin transition experiment</label><p className={styles.small}>Shows one reminder after a real ramp repair and outstanding tool loan. It changes no rules or save history.</p>
    {conflict && <button onClick={()=>window.location.reload()}>Reload this journey</button>}
    {world.swordCustody && <p>{swordCustodyDescription(world)}</p>}
    <button onClick={()=>setRoomMode(true)}>Enter room view</button><button onClick={()=>{introduction.open();setActivePanel(null);}}>How to play</button>
    {guideOpen && (campaign ? <CampaignGuidance world={world} /> : opening && world.room <= 1 ? <OpeningGuidance world={world} /> : <JourneyGuidance world={world} selected={Boolean(selected)} needsDetail={Boolean(review)} learning={learning} />)}
    <div className={styles.guideToggle}><button onClick={() => setGuideOpen(!guideOpen)}>{guideOpen ? "Hide guidance" : "Show guidance"}</button>{learning && <span>Separate practice. Your expedition is unchanged.</span>}</div>
    <p><Link href="/living-dungeon/journeys">Saved games</Link> · <Link href="/">Back to Delveworn</Link></p>
    <p>{!campaign&&reportRules(world)&&world.room===2?reportIntroduction:story}</p>{!campaign && <p><Link href="/living-dungeon">Play Living Dungeon</Link></p>}
<footer className={styles.footer}><div><b>{longer ? "Your own way through. Your choice of when to go home." : sidePractice || expanded ? "An optional detour. Your own way onward." : "Your own way through four rooms."}</b><p>Dialogue, combat, materials and consequences. Some ideas need abilities this world does not yet have. Sending your action starts the attempt. Tilly asks when something is unclear.</p><p><Link href="/living-dungeon/journeys">Saved games</Link></p></div><div>{confirmReset ? <><p>Replace only this {learning ? "learning practice" : "free expedition"}?</p><button onClick={restart} disabled={conflict}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</div></footer></>;
  const compactCampaign = campaign && mobile && !world.won && !journeyLost(world);
  const arrivalView = arrival && world && <CampaignArrivalView key={world.runId} world={world} arrival={arrival} onDismiss={() => setDismissedArrival(world.runId)} />;
  const introView = <Introduction step={introduction.step} handsFree={immersive || handsFree.active} practice={learning||sidePractice} onNext={introduction.next} onSkip={introduction.close} onRead={text=>{voice.unlock();voiceMode.current=true;announce(text);}} />;
  const roomThings = <div className={styles.thingList}>{available.map(t=><button key={t.id} onClick={()=>selectThing(t.id)}><b>{characterName(t)}</b><small>{sceneLocation(world,t)}{itemCondition(world,t)&&` · ${itemCondition(world,t)}`}</small></button>)}</div>;
  const queueStatus = queue.state.items.length>0?<aside className={styles.queueStatus} aria-label="Queue status"><span>{queue.state.items.length} {queue.state.items.length===1?'idea':'ideas'} waiting · {queue.state.paused?`Paused: ${queue.state.paused}`:queueBlocked?`Paused: ${queueBlocked}`:busy?'Waiting for Tilly’s reply':playbackPending||voice.active?'Waiting for the previous result to finish':'Ready to send'}</span><ol>{queue.state.items.map(item=><li key={item.id}>{item.text}</li>)}</ol><button onClick={()=>{setQueueExpanded(true);setActivePanel('rook');if(!mobile&&!immersive)panel.current?.scrollIntoView({block:'start'});}}>View queue</button><button disabled={!!queueBlocked||!!queue.state.editing} onClick={()=>queue.state.paused?queue.resume():queue.pause()}>{queue.state.paused?'Resume queue':'Pause queue'}</button><button onClick={queue.clear}>Clear queue</button></aside>:null;
  const characterConversation = portraitPerson && save && <CharacterConversation
    key={portraitPerson.id} person={portraitPerson} roomName={room.name}
    receipt={portraitReply?.receipt} reaction={portraitReply?.reaction} onClose={closePortrait}>
    {writingInPortrait ? <>
      <button type="button" onClick={() => { if (busy) stop(""); dictation.cancel(); setPortraitWriting(false); }}>Back to conversation choices</button>
      {attempt}
    </> : <>
      <NpcChat person={portraitPerson} save={save} turn={world.turn} disabled={conflict || busy || dictation.active} />
      {inspection}
    </>}
  </CharacterConversation>;
  const journeyLabel = discoveryPlace ? "Paths" : world.room === 5 ? "Detour"
    : longer ? `Ch ${world.room >= 9 ? 3 : world.room <= 3 ? 1 : 2}`
      : `${world.room + 1}/4`;
  if (immersive) return <main className={styles.page} onPointerDownCapture={sound.unlock} onKeyDownCapture={sound.unlock}><RoomMode moves={campaignStatus} queueStatus={queueStatus} soundControls={<SoundControls sound={sound} />}
    camera={camera} onCamera={setCamera} scene={<JourneyScene initialPlaybackSpeed={campaign ? 2 : undefined}
      beforeRoomInfo={compactCampaign && introduction.step === null ? arrivalView : null}
      arrivalHint={introduction.step === null && !compactCampaign ? arrival?.hint : undefined}
      arrival={introduction.step === null && !compactCampaign ? arrivalView : null} sound={sound.bridge} sceneControlRef={sceneControl} onPlaybackComplete={setFinishedMoment} narrationHold={narrationHold} walkingFeetRef={walkingFeetRef} onHelperAction={helperAction} onEmergencyEscape={() => prepareTravel(4)} helperDisabled={busy || conflict || dictation.active} moment={moment} world={world} selected={selected} onSelect={selectThing} onWalk={walk} walkingDisabled={conflict || world.won || journeyLost(world) || world.things.find(t => t.id === "player")?.tags.includes("bound")} compact />}
    panel={portraitPerson ? null : activePanel} panelContent={portraitPerson ? null : activePanel==='rook'?attempt:activePanel==='inspect'?inspection:activePanel==='things'?roomThings:activePanel==='journal'?journal:activePanel==='travel'?travel:menu}
    onRetry={handsFree.canRetry ? ()=>{voiceMode.current=true;void handsFree.retry();} : failedIdea ? ()=>retryIdea(true) : undefined} retryIn={handsFree.canRetry?handsFree.retryIn:ideaRetryIn}
    onPanel={navigate} onLeave={()=>{closeVoice();setRoomMode(false);}} onVoice={startHandsFree} onStopVoice={closeVoice} onInterrupt={stopCurrentAction}
    voiceActive={handsFree.active} voiceState={handsFree.status==='permission'?'Allow microphone':handsFree.status==='hearing'?'Hearing you':handsFree.status==='transcribing'?'Understanding words':busy?'Thinking':voice.status==='speaking'?'Speaking':voice.status==='loading'?'Preparing reply':handsFree.status==='paused'?'Listening paused':handsFree.active?'Listening':'Microphone off'}
    microphoneIssue={handsFree.issue} onMicrophoneHelp={()=>{setVoiceHelpOpen(true);navigate('menu');}}
    voiceError={handsFree.error||voice.error||(handsFree.status==='paused'?'Listening resumes after playback.':'')} heard={voiceHeard} caption={spokenCaption}
    outcome={outcomeReceipt || campaignRoomGoal(world) || currentGoal(world)} notice={[rampChoice ? `${rampChoice.title} ${rampChoice.lines.join(' ')}${rampChoice.statedGoal?` Your stated goal: ${rampChoice.statedGoal}`:''}`:'',storageNotice,continuationNotice,conflict?'This journey changed in another tab. Reload before acting.':'',voiceNotice,review ? `${review.proposal.understanding} ${review.proposal.reason}`:'',failedIdea?.message??'',message].filter(Boolean).join(' ')}
    actionActive={playbackPending || busy} goal={campaignRoomGoal(world) || currentGoal(world)} routes={!world.won && !journeyLost(world) ? connections.filter(c => !c.feedback.blocked).map(c => destinationName(c.destination)) : []}
    health={`${roomConditions(world).dark?"Dark":"Lit"}${roomConditions(world).smoke?" · Smoke":""} · Health ${vitality(world,'player').health}/${vitality(world,'player').max}${!swordHeldByPlayer(world)?' · Unarmed':''}`} warning={pendingOpeningWarning??''} introduction={introView}
  >{characterConversation}{rampChoice&&<button className={styles.dismissExperiment} onClick={()=>setRampChoice(null)}>Dismiss transition reminder</button>}</RoomMode></main>;
  return <main className={`${styles.page} ${mobile ? styles.mobilePage : ""}`} data-campaign={campaign || undefined} onPointerDownCapture={sound.unlock} onKeyDownCapture={sound.unlock}>
    {mobile ? <header className={styles.mobileHeader}><div><Link href={campaign ? "/" : "/living-dungeon/journeys"}>{campaign ? "← Delveworn" : "← Saved games"}</Link><h1>The Living Dungeon</h1>{!campaign && <small>Earlier saved game</small>}</div><button aria-label={`Open journey · ${journeyLabel}`} onClick={() => navigate("travel")}>{journeyLabel}</button><button aria-label="Help and options" onClick={() => navigate("menu")}>⋯</button></header> : <>    <nav className={styles.nav}><Link href="/">← Delveworn</Link><span>{campaign ? "THE LIVING DUNGEON" : "EARLIER SAVED GAME"}</span><Link href="/living-dungeon/journeys">Saved games</Link></nav>
    <header className={styles.header}><div><p className={styles.eyebrow}>YOUR IDEAS CHANGE THE JOURNEY</p><h1>{sidePractice ? "A detour worth trying." : learning ? "Try something of your own." : "The Living Dungeon"}</h1></div><Image src={ROOK_PORTRAIT} alt="Tilly, your fairy companion" width={92} height={92} /></header>
    <p className={styles.intro}>{campaign ? "Inspect people and objects or tell Tilly what you want to try." : "Tell Tilly your idea. Watch what changes, then choose your next move."}</p>
    <div className={styles.journeyTools}><button onClick={()=>setRoomMode(true)}>Enter room view</button><button onClick={introduction.open}>How to play</button><ol className={styles.roomTrail} aria-label="Your journey">{(longer ? world.visited : ROOMS.map((_,i)=>i)).map((i,index) => <li key={i} aria-current={world.room === i ? "step" : undefined}><span>{index + 1}</span>{roomDefinition(i).name}{world.visited.includes(i) && i !== world.room && <small>Visited</small>}</li>)}</ol>
    <div className={styles.guideToggle}><button onClick={() => setGuideOpen(!guideOpen)}>{guideOpen ? "Hide guidance" : "Show guidance"}</button>{learning && <span>Separate practice. Your expedition is unchanged.</span>}</div></div>
    {campaign && <details className={styles.pageSound}>
      <summary>Sound settings</summary>
      <SoundControls sound={sound} />
    </details>}
    {guideOpen && (campaign ? <CampaignGuidance world={world} /> : opening && world.room <= 1 ? <OpeningGuidance world={world} /> : <JourneyGuidance world={world} selected={Boolean(selected)} needsDetail={Boolean(review)} learning={learning} />)}
</>}
    {earlierSaveNotice && <aside className={styles.notice} aria-label="Earlier saved progress"><p>Your earlier progress is safe in <Link href="/living-dungeon/journeys">Saved games</Link>. Open it to continue or see recovery options.</p></aside>}
    {storageNotice && <div className={styles.notice}><p role="status">{storageNotice}</p>{unreadableSavedData !== null && <button onClick={downloadOriginalSavedData}>Download original saved data</button>}<button onClick={downloadJourney}>{unreadableSavedData !== null ? "Download this visit" : "Download journey"}</button></div>}
    {continuationNotice && <p className={styles.notice} role="status">{continuationNotice}</p>}
    {canReturnFromSurface(world) && <section className={styles.notice} aria-label="Keep exploring after your ending"><h2>{world.miloWaiting?"Milo is still waiting for you.":world.room===3?"There is more below Echo.":"Your way home is not the only way."}</h2><p>You chose the surface, so this journey has ended. Return to {room.name} to explore the other paths. Your health, belongings and earlier choices stay as they are.</p><button className={styles.primary} onClick={returnToDungeon} disabled={conflict||Boolean(storageNotice)}>Return to {room.name}</button><p className={styles.small}>Your completed ending is saved separately before you return. Returning does not spend a turn.</p><button onClick={downloadJourney}>Download this completed journey</button>{deeper&&!heart&&world.room===8&&<p><Link href="/living-dungeon/heart">Explore beyond the Old Lift in the Heart journey →</Link></p>}</section>}
    {longer && !opening && continuation && !save?.origin && !save?.entries.length && !conflict && <section className={styles.notice} aria-label="Continue an earlier journey"><h2>{heart?"Already reached the Old Lift?":"Already reached Echo?"}</h2><p>Copy your {continuation.name} from {heart?"the Old Lift":"Echo"} into this longer journey. Your earlier save and its ending stay exactly as they are.</p><button onClick={continueExisting}>{heart?"Continue from the Old Lift":"Continue from Echo"}</button><p>Or start at the Watch Room below and find your own way here.</p></section>}
    {conflict && <div role="alert" className={styles.notice}><p>This journey changed in another tab.</p><button onClick={() => window.location.reload()}>Reload the updated room</button></div>}
    {!compactCampaign && <section data-discovery={discoveryPlace || undefined} data-finished={world.won||undefined} data-opening={opening||undefined} className={styles.arrival} aria-label={campaign ? "Your situation" : opening ? "Opening situation" : undefined} aria-live="polite">{!(mobile && discoveryPlace) && <b>{world.won ? "You found your way." : campaignGoal ?? currentGoal(world)}</b>}{world.won ? <p>{epilogue(world)[0]}</p> : mobile && discoveryPlace ? <details><summary>About this place</summary><p>{story}</p></details> : <p>{!campaign&&reportRules(world)&&world.room===2?reportIntroduction:story}</p>}{!opening && advice.map(line=><p key={line}>{line}</p>)}{opening && <OpeningMap world={world} />}{openingRemark && <p className={styles.openingRemark} aria-label={campaign ? "A reaction to your idea" : "Tilly notices"}>{campaign ? openingRemark : `Tilly: “${openingRemark}”`}</p>}</section>}
    {opening && openingStatus(world).length > 0 && <section className={styles.openingWarning} aria-label="What may happen next" role="status">{openingStatus(world).map(line=><p key={line}>{line}</p>)}</section>}
    {campaign && resumingOpening && replay && <CampaignResume world={world} memory={replay.memory} onJournal={()=>{setFullHistoryRequest(n=>n+1);if(mobile)navigate("journal");}} />}{opening && !campaign && resumingOpening && replay && <OpeningResume world={world} memory={replay.memory} onJournal={()=>{setFullHistoryRequest(n=>n+1);if(mobile)navigate("journal");}} />}
    <div className={styles.layout}>
      <section className={styles.world} aria-label="Room and belongings">{introView}<JourneyScene initialPlaybackSpeed={campaign ? 2 : undefined} beforeRoomInfo={mobile && campaignStatus} arrivalHint={introduction.step === null && !compactCampaign ? arrival?.hint : undefined} arrival={introduction.step === null && !compactCampaign ? arrivalView : null} sound={sound.bridge} sceneControlRef={sceneControl} onPlaybackComplete={setFinishedMoment} narrationHold={narrationHold} walkingFeetRef={walkingFeetRef} onHelperAction={helperAction} onEmergencyEscape={() => prepareTravel(4)} helperDisabled={busy || conflict || dictation.active} moment={moment} world={world} selected={selected} onSelect={selectThing} onWalk={walk} walkingDisabled={conflict || world.won || journeyLost(world) || world.things.find(t => t.id === "player")?.tags.includes("bound")} compact={mobile}>{mobile && <>{health}{roomFeedback}</>}</JourneyScene>
        {result.length > 0 && !mobile && (!quickActionOutcome || ended) && <div className={styles.roomOutcome} aria-label="Room outcome"><b>WHAT ACTUALLY HAPPENED</b><p>{outcomeReceipt}</p><button onClick={voiceDetails}>Full details</button></div>}
        {queueStatus}
        {!mobile && <>{health}{!campaign && inspection}{belongings}</>}

        {compactCampaign && <section className={styles.roomNotes} aria-label="Your situation">
          <details>
            <summary>About this place</summary>
            <p>{story}</p>
            {introduction.step === null && arrivalView}
            {openingRemark && <p className={styles.openingRemark} aria-label="A reaction to your idea">{openingRemark}</p>}
            <OpeningMap world={world} />
          </details>
        </section>}
      </section>
      {!mobile && <section className={styles.decisions} aria-label="Your next attempt">{campaignStatus}{campaign && inspected && !portraitPerson && <section ref={inspectionPanel} tabIndex={-1} aria-label="Look closer">{inspection}</section>}{!writingInPortrait && attempt}{travel}{journal}</section>}
    </div>
    {mobile ? <>
      <MobileActionDock>
        {pendingOpeningWarning && <div className={styles.openingDockWarning} role="note" aria-label="Pending warning">{pendingOpeningWarning}</div>}
        {result.length > 0 && (!quickActionOutcome || ended) && <button className={`${styles.roomOutcome} ${styles.dockOutcome}`} aria-label="Room outcome" onClick={voiceDetails}><b>{result[0] === "Tilly replies." ? "TILLY’S REPLY" : "LATEST OUTCOME"} <small>Full details →</small></b><span role="status" aria-atomic="true">{outcomeReceipt}</span></button>}
        <button className={styles.rookAction} onClick={openWriting} disabled={conflict}><Image src={ROOK_PORTRAIT} alt="" width={36} height={36} /><span>{world.won ? "Your ending" : busy ? "Tilly is thinking…" : review ? "Clarify with Tilly" : !campaign && engaged.length ? "Fight or write" : "Write to Tilly"}</span></button>
        <button onClick={() => navigate("things")}>Things</button><button onClick={() => navigate("journal")}>Journal</button>
      </MobileActionDock>
      <MobileSheet finished={world.won} step={`${world.turn}-${review ? "review" : busy ? "waiting" : result.length ? "result" : "draft"}`} active={portraitPerson ? null : activePanel} onClose={() => navigate(null)} onNavigate={navigate}>
        {conflict && <p role="alert" className={styles.notice}>Another tab changed this journey. Close this panel and reload the updated room.</p>}
        {portraitPerson ? null : activePanel === "rook" ? attempt : activePanel === "inspect" ? inspection : activePanel === "things" ? <div className={styles.thingList}>{["Your satchel", "People", "In the room", "Carried by others"].map(group=><section key={group}><h3>{group}</h3>{available.filter(t=>group==="People"?t.kind==="person":t.kind==="object"&&(group==="Your satchel"?t.place==="player":group==="In the room"?["entry","table","gate"].includes(t.place):!["player","entry","table","gate"].includes(t.place))).map(t=><button key={t.id} onClick={()=>selectThing(t.id)}><b>{characterName(t)}</b><small>{sceneLocation(world,t)}{itemCondition(world,t)&&` · ${itemCondition(world,t)}`}</small>{world.living?.functions[t.id]&&<small>{world.living.functions[t.id].join(" · ")}</small>}</button>)}</section>)}</div> : activePanel === "journal" ? journal : activePanel === "travel" ? travel : activePanel === "menu" ? menu : null}
      </MobileSheet>
    </> : <footer className={styles.footer}><div><b>{longer ? "A longer journey, shaped by what you do." : sidePractice || expanded ? "An optional detour. Your own way onward." : "Your own way through four rooms."}</b><p>Dialogue, combat, materials and consequences. Some ideas need abilities this world does not yet have. Sending your action starts the attempt. Tilly asks when something is unclear.</p><p><Link href="/living-dungeon/journeys">Saved games</Link></p></div><div>{confirmReset ? <><p>Replace only this {learning ? "learning practice" : "journey"}?</p><button onClick={restart} disabled={conflict}>Yes, start a fresh journey</button><button onClick={() => setConfirmReset(false)}>Keep this journey</button></> : <button onClick={() => setConfirmReset(true)}>Start another approach</button>}</div></footer>}
    {characterConversation}
    <TillyBubble open={voiceOpen} hidden={mobile && activePanel !== null} enabled={spokenEnabled}
      disabled={conflict || world.won || journeyLost(world) || world.turn >= turnLimit(world)}
      busy={busy} recording={conversationMic.status} seconds={conversationMic.seconds} audio={voice.status}
      inputError={Boolean(conversationMic.error)} canRetry={conversationMic.canRetry} retryIn={conversationMic.retryIn} onRetry={conversationMic.retry}
      caption={spokenCaption} error={conversationMic.error || voice.error} transcript={failedIdea?.text ?? (spokenEnabled ? words : "")}
      ideaFailure={failedIdea ? { message: failedIdea.message, retryIn: ideaRetryIn } : null} onRetryIdea={() => retryIdea(true)}
      phase={spokenPhase}
      onOpen={openVoice} onClose={closeVoice} onRecord={startConversation} onSend={conversationMic.stop}
      onCancel={() => { conversationMic.cancel(); voice.stop(); if (busy) stop(""); }}
      onListen={listen} onStopAudio={voice.stop} onDetails={voiceDetails} onWrite={writeInstead} />
  </main>;
}
