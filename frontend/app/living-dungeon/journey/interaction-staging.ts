import { isDiscoveryOperation } from "./discovery-rules";
import { isSwordCustodyEffect, isSwordEscortEffect, swordCustodyItem } from "./sword-custody";
import { travelsAlone } from "./milo-wait";
import { isConstruction, isForging } from "./construction";
import { collaborationPoint } from "./milo-collaboration";
import { currentRules, characterCapabilities } from "./world-rules";
import { contactRules, type ContactMotion } from "./physical-contact";
import { materialRules, materialWorkspacePoint } from "./material-reach";
import { hasWorkbench } from "./discovery-scene";
/** Choreography for a committed turn. Rules resolve once; these frames only
 * explain that result. Recorded end positions survive reloads without rerouting. */
import { here, type Resolution, type ActorPositions, type Proposal, type Thing, type World } from "./engine";
import { vitality } from "./combat";
import { floorDistance, validPoint, walkRoute } from "./navigation";
import { roomLayout, shortName, BENCH_POSITION, type Point } from "./scene-layout";
import { roomTurn, type RoomBeat, type RoomTurn, type RoomInteraction } from "./room-events";
import { roomConnections } from "./side-trip";
import { roomDefinition } from "./rooms";
import { spacingRules, crowdingAt, chooseApproach } from "./approach-spacing";

const copy = <T,>(value: T): T => value === undefined ? value : JSON.parse(JSON.stringify(value));
export const interactionDistance = { conversation: 21, contact: 12, object: 9 } as const;
type Distance = keyof typeof interactionDistance;
const positions = (w: World): ActorPositions => Object.fromEntries(here(w).filter(t => t.kind === "person").map(t => [t.id, roomLayout(w).pointFor(t.id)]));
const pathLength = (route: Point[]) => route.slice(1).reduce((sum,p,i) => sum + floorDistance(p,route[i]),0);
const clearReach = (world:World,a:Point,b:Point) => !hasWorkbench(world) || Array.from({length:20},(_,i)=>{
  const x=a.left+(b.left-a.left)*i/20,y=a.top+(b.top-a.top)*i/20;
  return !(x>BENCH_POSITION.left-18 && x<BENCH_POSITION.left+18 && y>BENCH_POSITION.top-11 && y<BENCH_POSITION.top);
}).every(Boolean);

/** Choose a reachable side of a person/object, not their occupied footprint.
 * Front/back candidates let actors use a workbench without walking through it. */
export function approachRoute(world: World, actor: string, focus: Point, distance: Distance): Point[] | null {
  const start = roomLayout(world).pointFor(actor), wanted = interactionDistance[distance];
  const person = here(world).find(t => t.id === actor);
  if (!person || (currentRules(world) ? !characterCapabilities(world,actor).canMove : person.tags.includes("bound") || vitality(world, actor).health === 0)) return null;
  const alreadyClose=floorDistance(start,focus) <= wanted + 2.1 && (distance!=="contact" || clearReach(world,start,focus));
  if (alreadyClose && (!spacingRules(world) || crowdingAt(world,actor,start)<.08)) return null;
  const candidates: Point[] = [];
  for (const radius of [wanted, wanted + 2, Math.max(7,wanted - 2)]) {
    // Prefer side-by-side feet: stacked portraits obscure the exchange.
    for (const angle of [0, Math.PI, .35, -.35, Math.PI-.35, Math.PI+.35, Math.PI/2, -Math.PI/2]) {
      candidates.push({left:focus.left+Math.cos(angle)*radius,top:focus.top+Math.sin(angle)*radius/.667});
    }
  }
  const routes=candidates.filter(p=>validPoint(p) && (distance!=="contact" || clearReach(world,p,focus))).map(p => walkRoute(world,p,start,actor)).filter((route): route is Point[] => !!route);
  return spacingRules(world) ? chooseApproach(world,actor,routes,alreadyClose) : routes.sort((a,b) => pathLength(a)-pathLength(b))[0] ?? null;
}

import {isGateToll} from './gate-toll';

/** Receipt coordinates belong to the staged contact frame, after its checked
 * walks, rather than the start-of-turn positions in the world diff. */
function interactionAt(beat: RoomBeat, frame: World): RoomBeat {
  if (!beat.interaction) return beat;
  const interaction = copy(beat.interaction), layout = roomLayout(frame);
  const present = (id: string) => here(frame).some(t => t.id === id);
  interaction.from = interaction.kind === "handover" || interaction.kind === "place" ? copy(beat.from ?? layout.pointFor(interaction.actor)) : layout.pointFor(interaction.actor);
  interaction.to = interaction.to ?? (interaction.kind === "conversation" || interaction.kind === "contact" ? layout.pointFor(interaction.partner ?? interaction.target)
    : present(interaction.target) ? layout.pointFor(interaction.target) : copy(beat.point));
  return {...beat,interaction};
}
const transferInteraction = (actor: string, item: Thing, recipient?: string): RoomInteraction => ({
  kind:recipient ? "handover" : "place",actor,target:item.id,materials:[copy(item)],
  ...(recipient && recipient !== actor ? {partner:recipient} : {}),gesture:recipient === actor ? "pickup" : recipient ? "give" : "place",
});

export function stageRoomTurn(before: World, proposal: Proposal, outcome: Resolution): RoomTurn {
  const staged = stageResolvedTurn(before, proposal, outcome);
  // Authored reactions are committed once after the complete request. Sequence
  // segments predate them, so show each local speaker after the physical result.
  if (before.campaign && outcome.world.campaign) {
    const frame = copy(outcome.world); frame.actors = copy(staged.positions);
    for (const event of outcome.world.campaign.events) {
      if (!event.speaker || before.campaign.events.some(old => old.id === event.id) || !outcome.changes.includes(event.text)) continue;
      const person = here(frame).find(t => t.id === event.speaker);
      if (!person || !characterCapabilities(frame, person.id).canSpeak) continue;
      staged.beats.push(interactionAt({ kind: 'speech', target: person.id, name: shortName(person), text: event.text, point: roomLayout(frame).pointFor(person.id), frame: copy(frame), interaction:{kind:'conversation',actor:person.id,target:'player',partner:'player',gesture:'talk'} },frame));
    }
  }
  if (outcome.success) return staged;
  // A blocked next step has no resolved segment. Keep its actual explanation
  // after every committed frame, without staging an action that never happened.
  const specific = outcome.changes.find(line => /^(You fall\.|Milo has fallen\.)/.test(line))
    ?? outcome.changes.find(line => line.startsWith("The remaining plan stops:"))
    ?? outcome.changes.find(line => line.endsWith("; later steps did not run."));
  const interruption = specific?.replace(/^The remaining plan stops:\s*/, "")
    ?? (outcome.world.turn > before.turn ? "This attempt did not succeed. Time still passed." : "This attempt could not be carried out. The room has not changed.");
  if (!specific) return { ...staged, interruption };
  const frame = copy(outcome.world);
  frame.actors = copy(staged.positions);
  const stop: RoomBeat = { kind: "interrupted", target: "player", name: "Plan stopped", text: interruption,
    point: roomLayout(frame).pointFor("player"), frame };
  return { ...staged, interruption, beats: [...staged.beats, stop] };
}

function stageResolvedTurn(before: World, proposal: Proposal, outcome: Resolution): RoomTurn {
  if(outcome.reserveBefore) {
    const primary=stageResolvedTurn(before,proposal,{...outcome,world:outcome.reserveBefore,reserveBefore:undefined,reserveBeats:undefined});
    const beats=outcome.reserveBeats??[];
    return {...primary,beats:[...primary.beats,...beats],positions:{...primary.positions,...(outcome.world.room===3&&outcome.world.echoReserve?.point?{echo:outcome.world.echoReserve.point}:{})}};
  }
  if (outcome.agendaBefore) {
    const primary = stageResolvedTurn(before,proposal,{...outcome,world:outcome.agendaBefore,agendaBefore:undefined,agendaBeats:undefined});
    const changed = Object.keys(outcome.world.opening ?? {}).filter(id => outcome.agendaBefore!.opening?.[id as "gary"|"kevin"].state !== outcome.world.opening?.[id as "gary"|"kevin"].state);
    const actors = Object.fromEntries(changed.filter(id => here(outcome.world).some(t => t.id === id)).map(id => [id,roomLayout(outcome.world).pointFor(id)]));
    const beats = (outcome.agendaBeats ?? []).map(beat => ({...beat,frame:beat.frame ? {...beat.frame,actors:{...primary.positions,...beat.frame.actors}} : undefined}));
    return {...primary,beats:[...primary.beats,...beats],positions:{...primary.positions,...actors}};
  }
  if(outcome.segments?.length) {
    const beats:RoomBeat[]= [];let actors=before.actors;
    for(const segment of outcome.segments) {
      const staged=stageResolvedTurn(contactRules(segment.before) ? segment.before : {...segment.before,actors},segment.proposal,segment.result);beats.push(...staged.beats);actors=staged.positions;
    }
    return {id:`${outcome.world.runId}:${outcome.world.turn}`,room:outcome.world.room,turn:outcome.world.turn,beats,positions:actors};
  }
  if(outcome.companyBefore) {
    const primary = stageResolvedTurn(before,proposal,{...outcome,world:outcome.companyBefore,companyBefore:undefined,companyBeats:undefined});
    const beats=(outcome.companyBeats ?? []).map(beat=>({...beat,frame:beat.frame ? {...beat.frame,actors:{...primary.positions,milo:roomLayout(beat.frame).pointFor("milo")}} : undefined}));
    return {...primary,beats:[...primary.beats,...beats],positions:{...primary.positions,milo:roomLayout(outcome.world).pointFor("milo")}};
  }
  if(outcome.helperBefore) {
    const primary = stageResolvedTurn(before, proposal, {...outcome, world:outcome.helperBefore, helperBefore:undefined, helperBeats:undefined});
    const helperBeats = (outcome.helperBeats ?? []).map(beat => {
      const frame = beat.frame ? {...beat.frame, actors:{...primary.positions, milo:roomLayout(beat.frame).pointFor("milo")}} : outcome.world;
      const old = here(outcome.helperBefore!).find(t=>t.id === beat.target), item = beat.item;
      const giver = old && here(outcome.helperBefore!).find(t=>t.id === old.place && t.kind === "person");
      const interaction = item && beat.kind === "transfer" ? transferInteraction(item.place === "player" ? "milo" : giver?.id ?? "milo",item,item.place === "player" ? "player" : "milo") : undefined;
      return interactionAt({...beat,frame,...(interaction ? {interaction} : {})},frame);
    });
    return {...primary, beats:[...primary.beats,...helperBeats], positions:{...primary.positions, milo:roomLayout(outcome.world).pointFor("milo")}};
  }
  if(outcome.reportBefore) {
    const primary=stageResolvedTurn(before,proposal,{...outcome,world:outcome.reportBefore,reportBefore:undefined,reportBeats:undefined});
    const reportBeats=(outcome.reportBeats??[]).map(beat=>({...beat,frame:beat.frame?{...beat.frame,actors:{...primary.positions,...(beat.frame.room===2?{witness:beat.frame.courier!.point}:{})}}:undefined}));
    return {...primary,beats:[...primary.beats,...reportBeats],positions:{...primary.positions,...(outcome.world.room===2?{witness:outcome.world.courier!.point}:{})}};
  }
  const raw = roomTurn(before,proposal,outcome), after = outcome.world;
  let frame = copy(before);
  frame.turn = after.turn; frame.alert = after.alert;
  frame.actors = positions(before);
  const beats: RoomBeat[] = [];
  const face: Record<string,Point> = {};
  const find = (id: string) => here(frame).find(t => t.id === id);
  const point = (id: string) => roomLayout(frame).pointFor(id);
  const emit = (beat: RoomBeat) => {
    const repair = beat.interaction?.kind === "repair" && beat.interaction.partner === "milo" ? proposal.effects.find(e=>e.kind === "assist-repair" && e.target === beat.interaction!.target) : undefined;
    beats.push(interactionAt({...beat, frame:copy(frame),face:copy(face),...(repair ? {interaction:{...beat.interaction!,to:collaborationPoint(frame,repair)}} : {})},frame));
  };
  const move = (actor: string, route: Point[] | null, text: string) => {
    if (!route?.length) return;
    const t=find(actor); if(!t || (currentRules(frame) ? !characterCapabilities(frame,actor).canMove : t.tags.includes("bound") || vitality(frame,actor).health===0)) return;
    emit({kind:"approach",target:actor,name:shortName(t),text,point:route.at(-1)!,from:route[0],route});
    frame.actors![actor]=route.at(-1)!;
  };
  const approach = (actor: string, focus: string | Point, distance: Distance, label?: string) => {
    if (materialRules(before) && actor === "player" && before.room === after.room && !after.won) return;
    // Version 6 uses the engine's checked contact/speech routes. Never invent a
    // second approach while showing the already resolved physical effect.
    if (contactRules(before) && (distance !== "object" || proposal.effects.some(e => e.kind === "move" && find(e.target)?.kind === "object"))) return;
    const target = typeof focus === "string" ? point(focus) : focus;
    const name = label ?? (typeof focus === "string" ? find(focus)?.name ?? "the worktable" : "the worktable");
    move(actor,approachRoute(frame,actor,target,distance),`${actor === "player" ? "You approach" : `${find(actor)?.name} approaches`} ${name}.`);
    face[actor]=target;
    if (typeof focus === "string" && find(focus)?.kind === "person") face[focus]=point(actor);
  };
  const checkedMoves = (motions: ContactMotion[] = []) => {
    for (let index = 0; index < motions.length; index++) {
      const movement = motions[index], rider = motions[index + 1];
      if (after.discovery?.riding && !before.discovery?.riding && movement.actor === "safari-wildebeest" && rider?.actor === "player" && JSON.stringify(movement.route) === JSON.stringify(rider.route)) {
        frame.discovery = { ...frame.discovery!, riding: true };
        frame.actors!.player = movement.route[0];
        emit({ kind: "notice", target: "player", name: "You", text: "You climb onto the settled wildebeest.", point: movement.route[0], interaction: { kind: "contact", actor: "player", target: "safari-wildebeest", partner: "safari-wildebeest", gesture: "ride" } });
        face[movement.actor] = movement.focus; face.player = movement.focus;
        emit({ kind: "approach", target: movement.actor, rider: "player", name: "The Wildebeest", text: "You ride together along the dry bank.", point: movement.route.at(-1)!, from: movement.route[0], route: movement.route });
        frame.actors![movement.actor] = movement.route.at(-1)!; frame.actors!.player = rider.route.at(-1)!;
        index++; continue;
      }
      face[movement.actor] = movement.focus;
      move(movement.actor, movement.route, `${movement.actor === "player" ? "You move" : `${find(movement.actor)?.name} moves`} within reach.`);
    }
  };
  if(!!before.swordSheathed !== !!after.swordSheathed) {
    if(after.swordSheathed)frame.swordSheathed=true;else delete frame.swordSheathed;
    if(!proposal.effects.some(e=>e.kind === "sword"))emit({kind:"notice",target:"player",name:after.swordSheathed?"Sword sheathed":"Sword drawn",text:after.swordSheathed?"You put your sword in its scabbard.":"You draw your sword.",point:point("player")});
  }
  for (const step of outcome.preparations ?? []) {
    if (step.kind === "approach") checkedMoves([step.motion]);
    else {
      const item = find(step.item.id), giver = find(step.item.place);
      if (item) { if(proposal.effects.some(e=>e.kind === "throw" && e.materials[0] === item.id)) Object.assign(item,copy(step.item)); item.place = "player"; item.room = "party"; delete item.position; }
      emit({ kind: "transfer", target: step.item.id, name: step.item.name, text: `${step.item.name} collected for this attempt.`, preparation: true, item: copy(item), from: step.from, point: step.point, interaction: transferInteraction(giver?.kind === "person" ? giver.id : "player", step.item, "player") });
    }
  }
  if (!before.miloHome && after.miloHome) {
    const dropped = here(after).filter(t => t.kind === "object" && here(before).some(old => old.id === t.id && old.place === "milo"));
    for (const item of dropped) {
      Object.assign(find(item.id)!, copy(item));
      emit({kind:"transfer",target:item.id,name:item.name,text:`Milo sets down ${item.name} before leaving.`,item:copy(item),from:point("milo"),point:roomLayout(frame).pointFor(item.id),interaction:transferInteraction("milo",item)});
    }
    checkedMoves(outcome.approaches);
    frame = copy(after); frame.actors = positions(after);
    emit({kind:"notice",target:"player",name:"Milo is safe",text:"Milo reaches the surface safely. You can continue alone.",point:point("player")});
    for (const beat of raw.beats.filter(b => b.target !== "milo" && !dropped.some(t => t.id === b.target))) emit(beat);
    return {...raw,beats,positions:frame.actors};
  }
  if (!before.thudHome && after.thudHome) {
    const dropped=here(after).filter(t=>t.kind === "object" && here(before).some(old=>old.id===t.id&&old.place==="thud") && t.place !== "thud");
    for(const item of dropped) {
      Object.assign(find(item.id)!,copy(item));
      emit({kind:"transfer",target:item.id,name:item.name,text:`Thud sets down ${item.name} before leaving.`,item:copy(item),from:point("thud"),point:roomLayout(frame).pointFor(item.id),interaction:transferInteraction("thud",item)});
    }
    if(frame.living && after.living)frame.living.links=copy(after.living.links);
    const leaving=find("thud"),departed=after.things.find(t=>t.id === "thud");
    if(leaving && departed)leaving.tags=[...departed.tags];
    checkedMoves(outcome.approaches);
    frame=copy(after);frame.actors=positions(after);
    emit({kind:"notice",target:"player",name:"Thud is safe",text:outcome.changes.find(line=>line.startsWith("Thud chooses to leave")) ?? "Thud reaches the surface. You stay here.",point:point("player")});
    for(const beat of raw.beats.filter(b=>b.target!=="thud"&&!dropped.some(t=>t.id===b.target)))emit(beat);
    return {...raw,beats,positions:frame.actors};
  }
  // Show a real dismount before either checked walk, so the mounted torso
  // cannot drift alone towards the ground or over the river.
  if (before.discovery?.riding && after.discovery && !after.discovery.riding && outcome.success
    && proposal.effects.some(e=>isDiscoveryOperation(before,e) && (e.target==="safari-river" && e.name==="return" || e.target==="safari-wildebeest" && e.name==="dismount"))) {
    frame.discovery!.riding=false;
    emit({kind:"notice",target:"safari-wildebeest",name:"The Wildebeest",text:proposal.effects.some(e=>e.target==="safari-river") ? "You step down before returning across the river. The wildebeest stays on its bank." : "You step down onto a clear part of the dry bank. The wildebeest stays beside you.",point:point("safari-wildebeest"),interaction:{kind:"contact",actor:"player",target:"safari-wildebeest",partner:"safari-wildebeest",gesture:"dismount"}});
  }
  if (contactRules(before)) checkedMoves(outcome.approaches);
  if (outcome.support) {
    frame=copy(outcome.support.frame!); frame.turn=after.turn; frame.alert=after.alert; frame.actors=positions(outcome.support.frame!);
    const repair = proposal.effects.find(e => e.kind === "assist-repair");
    emit({...outcome.support,frame:undefined,...(outcome.success && repair ? {interaction:{kind:"tool" as const,actor:"milo",target:repair.target,partner:"player",gesture:"steady",to:collaborationPoint(frame,repair),materials:repair.materials.slice(0,1).map(id=>copy(find(id)!))}} : {})});
  }
  const toll=before.opening?proposal.effects.find(isGateToll):undefined;
  if (toll && outcome.success) {
    // Both checked routes finish before the atomic exchange becomes visible.
    const from=point("player");
    frame=copy(after); frame.actors=positions(after);
    const gate=find(toll.materials[1])!, item=find(toll.materials[0])!, person=find(toll.target)!;
    emit({kind:"open",target:gate.id,name:gate.name,text:`${person.name} opened ${gate.name}.`,point:point(gate.id),interaction:{kind:"gate",actor:person.id,target:gate.id,gesture:"open"}});
    emit({kind:"transfer",target:item.id,name:item.name,text:`You pay ${item.name} to ${person.name} for opening ${gate.name}. ${person.name} now owns it.`,item:copy(item),from,point:point(person.id),interaction:transferInteraction("player",item,person.id)});
    for (const beat of raw.beats.filter(b=>!(b.kind==="open"&&b.target===gate.id||b.kind==="transfer"&&b.target===item.id||b.kind==="notice"&&b.target===person.id&&b.text==="The agreement changed."))) emit(beat);
    return {...raw,beats,positions:frame.actors};
  }
  const sword = proposal.effects.find(isSwordCustodyEffect);
  if (sword && outcome.success) {
    const prior = before.swordCustody, oldHolder = prior?.holder ?? "player";
    const from = oldHolder === "floor" ? prior!.position! : point(oldHolder);
    frame = copy(after); frame.actors = positions(after);
    const item = swordCustodyItem(after)!;
    const holder = after.swordCustody!.holder;
    const at = holder === "floor" ? after.swordCustody!.position! : point(holder);
    if (sword.name.startsWith("pledge") && !before.things.find(t=>t.id==="echo-door")!.tags.includes("open"))
      emit({kind:"open",target:"echo-door",name:find("echo-door")!.name,text:`${find("echo")!.name} opens the gate under your sword pledge.`,point:point("echo-door"),interaction:{kind:"gate",actor:"echo",target:"echo-door",gesture:"open"}});
    const transferText=sword.name==='pledge-thud' ? 'Chairman holds your sword until you return with Thud.'
      : sword.name==='pledge' ? 'Chairman holds your sword. It still belongs to you.'
      : sword.name==='reclaim' ? 'Chairman returns your sword. You can use it again.'
      : sword.name==='give' ? 'You give away your sword. It now belongs to its holder.'
      : sword.name==='drop' ? 'Your sword is on the floor. Pick it up to use it.'
      : 'You pick up your sword. It is yours to use again.';
    emit({kind:"transfer",target:item.id,name:item.name,text:transferText,item,from,point:at,interaction:transferInteraction(oldHolder === "floor" ? holder : oldHolder,item,holder === "floor" ? undefined : holder)});
    for (const beat of raw.beats.filter(b=>!(b.kind==="open"&&b.target==="echo-door"))) emit(beat);
    return {...raw,beats,positions:frame.actors};
  }
  if (outcome.success && proposal.effects.some(isSwordEscortEffect)) {
    frame=copy(after); frame.actors=positions(after);
    emit({kind:"notice",target:"thud",name:"Thud",text:outcome.changes.find(line=>line.startsWith("Thud ")) ?? "Thud heard your request.",point:point("thud")});
    for (const beat of raw.beats) emit(beat);
    return {...raw,beats,positions:frame.actors};
  }
  const contactWords = [proposal.understanding,...proposal.effects.filter(e=>e.kind==="say" && e.target==="player").map(e=>e.text)].join(" ");
  const closeConversation = /\b(?:hands?|handshake|hug|embrace|whisper|hånd|hånden|klem|hvisk)\b/i.test(contactWords);
  const calling = /\b(?:shout|yell|call out|call across|from across|rop|roper)\b/i.test(contactWords);
  const partner = proposal.effects.find(e=>e.kind==="say" && e.target!=="player" && find(e.target)?.kind==="person")?.target;

  if (before.room !== after.room || after.won) {
    const passage=roomConnections(before).find(c=>c.destination===after.room);
    const exit=before.scenario && passage?.door ? point(passage.door) : proposal.effects[0]?.kind==="travel" && Number(proposal.effects[0].target)<before.room ? {left:15,top:86} : point(roomDefinition(before.room).door);
    const exitName=before.scenario&&passage?.door ? find(passage.door)?.name : proposal.effects[0]?.kind==="travel"&&Number(proposal.effects[0].target)<before.room ? "the entrance" : find(roomDefinition(before.room).door)?.name;
    approach("player",exit,"object",exitName);
    if(!travelsAlone(before)) {
      if(materialRules(before)) approach("milo",exit,"object",exitName);
      else approach("milo",point("player"),"contact");
    }
    if(before.swordCustody?.escort?.following) approach("thud",exit,"object",exitName);
    frame=copy(after); frame.actors=positions(after);
    for (const beat of raw.beats) emit({...beat,point:roomLayout(frame).pointFor(beat.target)});
    return {...raw,beats,positions:frame.actors};
  }

  // Keep unchanged figures at their actual spots even if a later object change
  // would make the automatic layout choose different positions for them.
  const destinationLayout=roomLayout(after);
  if(outcome.success && proposal.effects.some(e=>e.kind==="retreat")) move("player",walkRoute(frame,{left:15,top:83},point("player")),"You fall back towards the entrance.");
  if(outcome.success) for(const e of proposal.effects.filter(e=>["brace","detach","consume","repair","fit-repair","assist-repair","climb","connect","rest"].includes(e.kind))) {
    if(find(e.target)) approach("player",e.target,"object");
    if (!materialRules(before)) frame.attachments=copy(after.attachments);
  }
  const tagKinds: Partial<Record<RoomBeat["kind"], Thing["tags"][number]>> = {free:"bound",bound:"bound",wet:"wet",open:"open",closed:"open",dark:"burning",fire:"burning",quiet:"quiet",friendly:"friendly",distracted:"distracted",broken:"broken",disguised:"disguised"};
  const revealConnections = () => {
    frame.attachments=copy(after.attachments);
    if(frame.living && after.living) frame.living.links=copy(after.living.links);
    // Gathering can leave a material in the same final zone as before the
    // attempt. There is then no raw transfer diff to move it out of the hands.
    for(const link of [...after.attachments,...(after.living?.links ?? [])]) {
      const material=find(link.material), next=here(after).find(t=>t.id===link.material);
      if(material && next) { material.place=next.place;material.room=next.room; }
    }
  };
  const ordered=[...raw.beats];
  // Repair the surface first; an opening caused by that repair follows the
  // fitted part, rather than announcing a usable route before any work.
  for (const repair of ordered.filter(beat=>beat.interaction?.kind === "repair")) {
    const opening = ordered.findIndex(beat=>beat.kind === "open" && beat.target === repair.target), completion = ordered.indexOf(repair);
    if(opening >= 0 && completion > opening) { ordered.splice(completion,1);ordered.splice(opening,0,repair); }
  }
  if(before.helper?.kind === "hold" && ["working","blocked"].includes(before.helper.status) && after.helper?.status === "cancelled") {
    const release=ordered.findIndex(b=>b.kind === "notice" && b.target === "milo" && b.text === after.helper!.message);
    // Show the released grip before a move, reused support or guard closure.
    if(release>0)ordered.unshift(...ordered.splice(release,1));
  }
  if (materialRules(before)) ordered.sort((a,b) => Number(a.kind === "damage" && a.target === "player") - Number(b.kind === "damage" && b.target === "player"));
  const pendingInjuries = new Set(ordered.filter(beat => beat.kind === "damage").map(beat => beat.target));
  const visibleCombat = (combat: NonNullable<World["combat"]>) => {
    const visible = copy(combat);
    for (const target of pendingInjuries) visible.health[target] = vitality(frame,target).health;
    return visible;
  };
  let responsesShown = false;
  const discoveryOperation=proposal.effects.find(e=>isDiscoveryOperation(before,e));
  for (const free of ordered.filter(b=>b.kind==="free")) {
    const movement=ordered.findIndex(b=>b.kind==="move" && b.target===free.target), release=ordered.indexOf(free);
    if(movement>=0 && release>movement) { ordered.splice(release,1);ordered.splice(movement,0,free); }
  }
  for (const original of ordered) {
    if (contactRules(before) && !responsesShown && original.kind === "damage" && original.target === "player") { checkedMoves(outcome.responses); responsesShown = true; }
    const beat={...original}, old=find(beat.target), next=here(after).find(t=>t.id===beat.target);
    if (!(outcome.success && proposal.effects.some(e=>e.kind === "place" && e.target === beat.target)) && materialRules(before) && beat.kind === "transfer" && old?.place === next?.place && outcome.preparations?.some(s => s.kind === "gather" && s.item.id === beat.target)) continue;
    const source=old ? point(old.id) : beat.from;
    if (beat.kind === "throw" && old && next) {
      beat.from=point("player"); beat.point=next.position!; face.player=beat.point;
      emit(beat); Object.assign(old,copy(next)); continue;
    }
    if (beat.kind==="speech") {
      const listener=beat.target==="player" ? partner : beat.target;
      if (listener && !calling && !proposal.effects.some(e=>e.kind==="operate" && !isDiscoveryOperation(before, e))) approach("player",listener,closeConversation ? "contact" : "conversation");
      if (listener) { face.player=point(listener);face[listener]=point("player"); }
    } else if (beat.kind==="transfer" && old && next) {
      // A carried gift comes from its holder; a loose thing is collected where
      // it actually lies. Never animate an item flying across the whole room.
      const holder=find(old.place), recipient=find(next.place);
      if(holder?.kind==="person" && recipient?.kind==="person") {
        const receiverCanWalk=currentRules(frame)?characterCapabilities(frame,recipient.id).canMove:!recipient.tags.includes("bound") && vitality(frame,recipient.id).health>0;
        approach(receiverCanWalk ? recipient.id : holder.id,receiverCanWalk ? holder.id : recipient.id,"contact");
        beat.from=point(holder.id);
      } else if(recipient?.kind==="person") {
        approach(recipient.id,old.id,"object");beat.from=point(old.id);
      } else {
        const carrier=holder?.kind==="person" ? holder.id : "player";
        if(!holder) {
          approach(carrier,old.id,"object");const pickup=point(old.id);
          old.place="player";old.room="party";
          emit({kind:"transfer",target:old.id,name:old.name,text:`${old.name} picked up.`,preparation:true,item:copy(old),from:pickup,point:point(carrier),interaction:transferInteraction(carrier,old,carrier)});
        }
        approach(carrier,destinationLayout.pointFor(next.id),"object");beat.from=point(carrier);
      }
    } else if(beat.kind==="sound") {
      if(!proposal.effects.some(e=>e.kind==="trigger")) approach("player",beat.target,"object");frame.lastSound=copy(after.lastSound);
      if(frame.lastSound)frame.lastSound.point=point(beat.target);
    } else if (beat.kind==="move" && old && next) {
      if(after.lastSound && here(after).find(t=>t.id===after.lastSound!.source)?.position && outcome.responses?.some(m=>m.actor===old.id)) continue;
      if(next.tags.includes("distracted") && after.lastSound && proposal.effects.some(e=>(e.kind==="sound"||e.kind==="trigger"))) approach(old.id,after.lastSound.point ?? destinationLayout.pointFor(after.lastSound.source),"object");
      else move(old.id,walkRoute(frame,destinationLayout.pointFor(old.id),point(old.id),old.id) ?? approachRoute(frame,old.id,destinationLayout.pointFor(old.id),"object"),`${shortName(old)} moves to the ${next.place}.`);
    } else if (beat.kind==="craft") {
      // Work at the actual workspace, and approach loose materials first when necessary.
      for (const e of proposal.effects.filter(e=>isConstruction(e))) for (const id of e.materials) if(find(id) && !["player","milo"].includes(find(id)!.place)) approach("player",id,"object");
      const forge = proposal.effects.find(e=>isForging(e) && e.name.trim()===beat.item?.name);
      approach("player",forge?.target ?? materialWorkspacePoint(frame),"object");
    } else if (beat.kind==="strike") {
      approach(beat.source ?? "player",beat.target,"contact");
      beat.from=point(beat.source ?? "player");
      face[beat.source ?? "player"] = point(beat.target);
      if (beat.weapon === "equipped-sword") frame.swordSheathed = after.swordSheathed;
    } else if (beat.kind==="damage") {
      if (beat.cause === "melee" && beat.source) {
        approach(beat.source,beat.target,"contact");
        face[beat.source] = point(beat.target);
        face[beat.target] = point(beat.source);
      }
    } else if (beat.kind==="miss") {
      const attempt=proposal.effects.find(e=>e.kind!=="say" && e.target);
      if (attempt && !isGateToll(attempt) && !isSwordCustodyEffect(attempt) && find(attempt.target) && (!["wait","travel","defend","retreat","operate"].includes(attempt.kind) || isDiscoveryOperation(before, attempt))) {
        const target=find(attempt.target)!,holder=find(target.place),focus=holder?.kind==="person" ? holder : target;
        approach("player",focus.id,focus.kind!=="person" ? "object" : attempt.kind==="tag" && ["friendly","distracted"].includes(attempt.tag) && !closeConversation ? "conversation" : "contact");
      }
    } else if (["friendly","distracted"].includes(beat.kind) && !calling && proposal.effects.some(e=>e.target===beat.target && e.kind==="tag")) {
      approach("player",beat.target,closeConversation ? "contact" : "conversation");
    } else if (["free","bound","wet","open","dark","fire","broken","quiet"].includes(beat.kind)) {
      // Expiring fire and automatic reactions are not player interactions.
      if (beat.target!=="player" && proposal.effects.some(e=>e.target===beat.target && (!["say","operate"].includes(e.kind) || isDiscoveryOperation(before, e)))) approach("player",beat.target,old?.kind==="person" ? "contact" : "object");
    } else if (beat.kind==="closed") {
      if (outcome.changes.some(line=>line.includes("shuts the unbraced gate.")) && roomDefinition(frame.room).watcher) approach(roomDefinition(frame.room).watcher!,beat.target,"object");
      else if(!proposal.effects.some(e=>e.kind==="operate"&&e.target===beat.target && !isDiscoveryOperation(before, e))) approach("player",beat.target,"object");
    } else if(beat.kind==="notice" && proposal.effects.some(e=>e.target===beat.target && (e.kind==="disarm" || e.kind==="rearm"))) {
      approach("player",beat.target,"contact");
    }

    if(beat.kind === "notice" && beat.target === "milo" && (after.helper?.kind === "hold" || frame.helper?.kind === "hold")) frame.helper=copy(after.helper);
    // Reveal only the change belonging to this beat. In particular, the gate,
    // captivity and ownership must not change on screen before the approach.
    if (old && next) {
      if (beat.kind==="move" || beat.kind==="transfer") { old.place=next.place;old.room=next.room; if(next.position) old.position=copy(next.position); else delete old.position; }
      if (materialRules(before) && (beat.kind === "transfer" || beat.condition || tagKinds[beat.kind] || beat.kind === "notice" && proposal.effects.some(e=>e.target===beat.target && ["connect","brace","detach","repair","fit-repair","assist-repair"].includes(e.kind)))) revealConnections();
      const tag=beat.condition?.tag ?? tagKinds[beat.kind];
      if(tag) old.tags=next.tags.includes(tag) ? [...new Set([...old.tags,tag])] : old.tags.filter(t=>t!==tag);
      if(tag && ["wet","open","burning","quiet"].includes(tag)) frame.attachments=copy(after.attachments);
      if(beat.kind==="friendly" && beat.target==="gary")frame.garyPermission=after.garyPermission;
      if(beat.kind==="wet") { old.water=next.water; for(const t of frame.things) if(t.water!==undefined) t.water=after.things.find(n=>n.id===t.id)?.water; }
      if (after.combat && (beat.kind === "damage" || beat.kind === "notice" || beat.kind === "fire")) {
        if (beat.kind === "damage") pendingInjuries.delete(beat.target);
        frame.combat = visibleCombat(after.combat);
      }
    }
    if(beat.kind==="craft" && next) {
      const materials=proposal.effects.filter(e=>isConstruction(e)).flatMap(e=>e.materials);
      const made=copy(next);made.place="player";made.room="party";
      frame.things=frame.things.filter(t=>!materials.includes(t.id));frame.things.push(made);
      // Reveal the actual recipe at creation, including during replay.
      if(frame.living && after.living?.functions[made.id]) frame.living.functions[made.id]=copy(after.living.functions[made.id]);
      emit({...beat,point:point("player"),text:`${made.name} made.`});
      if(next.place!=="player") {
        if(materialRules(before)) checkedMoves(outcome.completion);
        const recipient=find(next.place);
        approach("player",recipient?.kind==="person" ? recipient.id : destinationLayout.pointFor(next.id),recipient?.kind==="person" ? "contact" : "object");
        const from=point("player");made.place=next.place;made.room=next.room;
        emit({kind:"transfer",target:made.id,name:made.name,text:beat.text,item:copy(made),from,point:point(made.id),interaction:transferInteraction("player",made,recipient?.kind === "person" ? recipient.id : undefined)});
      }
      continue;
    }
    if(!next && old && beat.kind==="notice") frame.things=frame.things.filter(t=>t.id!==old.id);
    if (after.discovery && before.discovery) {
      const sourceRead=proposal.effects.some(e=>e.kind==="read" && e.target===beat.target) && beat.kind==="notice";
      const operationReceipt=discoveryOperation && (beat.target===discoveryOperation.target || discoveryOperation.target==="safari-river" && beat.target==="safari-bank") && !["approach","move","damage","miss"].includes(beat.kind);
      const animalConsequence=beat.target==="safari-crocodile" && beat.text.startsWith("The crocodiles finish") || beat.target==="safari-wildebeest" && ["damage","friendly","bound"].includes(beat.kind);
      if(sourceRead || operationReceipt || animalConsequence) {
        frame.discovery=copy(after.discovery);
        if(operationReceipt) revealConnections();
        if(beat.target==="password-chest" && beat.kind==="open") {
          for(const item of here(after)) if(!frame.things.some(existing=>existing.id===item.id)) frame.things.push(copy(item));
        }
      }
    }
    if(beat.kind==="report") frame.reports=copy(after.reports);
    beat.point=find(beat.target) ? point(beat.target) : source ?? point("player");
    emit(beat);
    if(outcome.reserveQuench&&beat.kind==='damage'&&beat.target==='echo') {
      const q=outcome.reserveQuench;
      frame.combat=q.before.combat && visibleCombat(q.before.combat);
      emit({kind:'fire',target:'echo',name:'Echo',text:'The burning hit catches Echo alight. The impact injury remains.',point:point('echo')});
      frame.combat=q.after.combat && visibleCombat(q.after.combat);frame.echoReserve=copy(q.after.echoReserve);
      const reserve=find('echo-water'),used=q.after.things.find(t=>t.id==='echo-water');if(reserve&&used)reserve.water=used.water;
      emit({kind:'wet',target:'echo',name:'Echo',text:q.text,point:point('echo'),interaction:{kind:'pour',actor:'echo',target:'echo',materials:q.before.things.filter(t=>t.id==='echo-water').map(copy),gesture:'pour'}});
    }
  }
  if (contactRules(before) && !responsesShown) checkedMoves(outcome.responses);
  if (after.swordCustody && before.swordCustody?.holder !== after.swordCustody.holder) {
    frame.swordCustody=copy(after.swordCustody);
    const item=swordCustodyItem(after)!;
    emit({kind:"transfer",target:item.id,name:item.name,text:"The sword falls to the floor. Its ownership has not changed.",item,point:after.swordCustody.position ?? point("player"),interaction:{...transferInteraction(before.swordCustody?.holder ?? "player",item),gesture:"fall"}});
  }
  return {...raw,beats,positions:copy(frame.actors!)};
}
