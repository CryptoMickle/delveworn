"use client";

import { memo, useId } from "react";
import Image from "next/image";
import { AvatarSprite } from "../../dungeon/avatar-art";
import "../../dungeon/avatar-art.css";
import { EnemySprite, getEnemyArt } from "../../dungeon/scene";
import { MerchantSprite } from "../../dungeon/merchant-art";
import { entityName, guardianCast, isKevin, isMilo, isMiloEcho, isNell, KEVIN_NAME, MILO } from "./identities";
import type { Entity, Family, Room, Verb } from "./types";
import styles from "./mind.module.css";
import fairyMotion from "./fairy-motion.module.css";
import { CHARACTER_SCALE, CHARACTER_ART_SCALE, PROP_SCALE, type SceneCharacter } from "../scene-scale";

export const MIND_ATLAS = "/living-dungeon/mind-atlas-v1.webp";
export const RELIC_ART = "/assets/relics/echo-lens.webp";
export const ROOK_SPRITE = "/characters/rook-fairy-v1.png";
export const ROOK_PORTRAIT = "/characters/rook-fairy-portrait-v1.png";
export const MILO_SPRITE = "/characters/milo-wrongturn-v1.png";
export const NELL_SPRITE = "/characters/nell-quill-v1.png";
export const MILO_PORTRAIT = "/characters/milo-wrongturn-portrait-v1.png";
// Reuse Miss Morgue's original monster painting and its existing cutout.
export const WITNESS_ART = getEnemyArt(0, 11);
export const WITNESS_FACE = "635 50 280 280";
export const LAST_WITNESS_SPRITE = "/characters/last-witness-v1.png";

/** Tight silhouette windows keep padding in the source art out of world scale. */
export function CastSprite({ character, orientation = "north", walking = false, facing = "right", spriteSrc }: { character: SceneCharacter; orientation?: "north" | "south"; walking?: boolean; facing?: "left" | "right"; spriteSrc?: string }) {
  if (character === "rune-keeper") return <EnemySprite type={2} room={21} />;
  if (character === "court-king") return <EnemySprite type={3} room={31} />;
  if (character === "court-queen") return <EnemySprite type={0} room={31} />;
  if (character === "safari-crocodile" || character === "safari-wildebeest") return <svg viewBox={character === "safari-crocodile" ? "65 15 1470 973" : "0 20 1208 1267"} aria-hidden="true" data-discovery-character={character}><image href={`/living-dungeon/discovery/${character}-v1.webp`} width={character === "safari-crocodile" ? 1536 : 1222} height={character === "safari-crocodile" ? 1024 : 1287} /></svg>;
  if (character === "gary") return <EnemySprite type={1} room={1} />;
  if (character === "witness") return <EnemySprite type={0} room={11} />;
  if (character === "echo") return <EnemySprite type={3} room={31} />;
  if (character === "overseer") return <EnemySprite type={3} room={21} />;
  if (character === "thud") return <EnemySprite type={2} room={1} />;
  if (character === "kevin") return <MerchantSprite />;
  if (character === "player") return <svg viewBox={orientation === "north" ? "140 90 1060 1080" : "175 65 1030 1110"} style={{ transform: facing === "left" ? "scaleX(-1)" : undefined, transformOrigin: "50% 50%" }} data-avatar-facing={facing} aria-hidden="true"><svg width="1230" height="1278" style={{ width: 1230, height: 1278 }}><AvatarSprite orientation={orientation} walking={walking} /></svg></svg>;
  const source = { milo: [MILO_SPRITE, "190 20 850 1210"], nell: [NELL_SPRITE, "275 0 700 1245"], "last-witness": [LAST_WITNESS_SPRITE, "355 0 550 1240"] }[character];
  return <svg viewBox={source[1]} aria-hidden="true"><image href={spriteSrc ?? source[0]} width="1254" height="1254" data-character={character} /></svg>;
}

/** A mounted rider uses the same adventurer painting; lower legs sit behind
 * the animal instead of a second standing adventurer on the floor. */
export function MountedAvatar({facing="right"}:{facing?: "left" | "right"}) {
  return <svg viewBox="140 90 1060 650" style={{transform:facing==="left"?"scaleX(-1)":undefined,overflow:"hidden"}} aria-hidden="true" data-mounted-avatar><svg width="1230" height="1278" style={{width:1230,height:1278}}><AvatarSprite orientation="north" /></svg></svg>;
}

// Face-and-shoulder windows into the original paintings preserve each character's identity.
const GUARDIAN_FACES: Record<Exclude<Family, "echo">, string> = {
  bell: "205 25 330 330", kiln: "655 125 350 350", archive: "160 0 290 290",
  bridge: "675 135 350 350", garden: "665 5 350 350",
  tribunal: "630 145 360 360", reservoir: "570 20 370 370",
};

function FacePortrait({ src, width = 1254, height = 1254, viewBox, label }: { src: string; width?: number; height?: number; viewBox: string; label: string }) {
  return <div className={styles.rookPortrait}><svg viewBox={viewBox} role="img" aria-label={label} focusable="false" data-character-portrait>
    <image href={src} width={width} height={height} />
  </svg></div>;
}

export function KevinPortrait() {
  return <FacePortrait src="/characters/merchant-quartermaster-kevin.webp" width={1672} height={941} viewBox="585 85 280 280" label={KEVIN_NAME} />;
}

export function RookSprite({ x = -26, y = -36, size = 52, src = ROOK_SPRITE }: { x?: number; y?: number; size?: number; src?: string }) {
  const id = useId();
  // Animate pieces of the same painting. Keep the face, hands and clothing steady
  // inside the hover; only the exposed wings fold around their roots.
  const leftWing = "M0 0H505L545 340 507 371 478 409 439 438 407 484 382 540 350 559 325 609 316 657 300 682H0Z";
  const rightWing = "M1254 0H900V300L874 320 891 362 908 381 910 425 882 483 864 515 813 529 797 557 810 619 839 660 857 706 881 754 903 868H1254Z";
  return <g transform={`translate(${x} ${y}) scale(${size / 1254})`} pointerEvents="none" data-fairy-motion>
    <defs>
      <clipPath id={`${id}-left`}><path d={leftWing} /></clipPath>
      <clipPath id={`${id}-right`}><path d={rightWing} /></clipPath>
      <clipPath id={`${id}-body`}><path d={`M0 0H1254V1254H0Z ${leftWing} ${rightWing}`} clipRule="evenodd" /></clipPath>
    </defs>
    <g className={fairyMotion.hover}>
      <g transform="translate(540 430)"><g className={fairyMotion.leftWing}><g transform="translate(-540 -430)">
        <image href={src} width="1254" height="1254" clipPath={`url(#${id}-left)`} aria-hidden="true" />
      </g></g></g>
      <g transform="translate(790 455)"><g className={fairyMotion.rightWing}><g transform="translate(-790 -455)">
        <image href={src} width="1254" height="1254" clipPath={`url(#${id}-right)`} aria-hidden="true" />
      </g></g></g>
      <image href={src} width="1254" height="1254" clipPath={`url(#${id}-body)`} data-companion="rook" role="img" aria-label="Tilly, your fairy companion" />
    </g>
  </g>;
}

/** Shared Delveworn paintings. Presentation never selects or changes a scenario. */
const ROOM_ART: Record<Family, string> = {
  bell: "/dungeon/stone-room.webp",
  kiln: "/dungeon/rooms/original/orc-2-brutus.webp",
  archive: "/dungeon/rooms/original/boss-2-senior-dungeon-lord.webp",
  bridge: "/dungeon/rooms/original/orc-1-thud.webp",
  garden: "/dungeon/rooms/original/zombie-3-velvet-rot.webp",
  tribunal: "/dungeon/rooms/original/boss-1-dungeon-lord.webp",
  reservoir: "/dungeon/rooms/original/zombie-2-miss-morgue.webp",
  echo: "/dungeon/rooms/original/boss-4-chairman-below.webp",
};
export const roomArtwork = (family: Family) => ROOM_ART[family];

type AtlasPart = "cartographer" | "scribe" | "bell" | "brazier" | "relay" | "cover" | "exit";
const CROPS: Record<AtlasPart, string> = {
  cartographer: "474 50 247 475", scribe: "797 54 283 471", bell: "1157 76 359 437",
  brazier: "76 565 254 379", relay: "429 526 293 435", cover: "763 535 368 424", exit: "1140 554 379 404",
};

/** Same black-key technique as the existing adventurer. The sheet is fetched once. */
export const AtlasSprite = memo(function AtlasSprite({ part, className }: { part: AtlasPart; className?: string }) {
  const id = useId();
  return <svg viewBox={CROPS[part]} className={className} aria-hidden="true" focusable="false" data-art={part}>
    <defs><filter id={id} colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  20 20 20 0 -0.15" result="key" />
      <feComposite in="SourceGraphic" in2="key" operator="in" />
    </filter></defs>
    <image href={MIND_ATLAS} width="1536" height="1024" filter={`url(#${id})`} />
  </svg>;
});

function Mechanism({ family }: { family: Family }) {
  const id = useId();
  return <svg viewBox="-34 -52 68 80" aria-hidden="true" focusable="false">
    <defs><linearGradient id={id}><stop stopColor="#3b2e20" /><stop offset=".35" stopColor="#c3a06a" /><stop offset=".55" stopColor="#6d5235" /><stop offset=".8" stopColor="#aa8350" /><stop offset="1" stopColor="#30281f" /></linearGradient></defs>
    <path d="M-24 25-18 15V-26H18V15L25 25Z" fill="#302c26" stroke="#9b825a" />
    {family === "archive" ? <>
      {[-18, -9, 0, 9, 18].map((x, i) => <g key={x}><rect x={x - 3} y={-47 + Math.abs(2 - i) * 5} width="7" height={57 - Math.abs(2 - i) * 5} rx="2" fill={`url(#${id})`} stroke="#d0ab70" strokeWidth=".5" /><path d={`M${x - 1} 5v-5`} stroke="#151715" strokeWidth="3" /></g>)}
      <path d="M-26 12H26V24H-26Z" fill={`url(#${id})`} stroke="#b89565" />
    </> : <>
      <circle cy="-8" r="27" fill="#202625" stroke="#453829" strokeWidth="8" /><circle cy="-8" r="25" fill="none" stroke={`url(#${id})`} strokeWidth="5" />
      {[0, 60, 120].map(angle => <path key={angle} d="M-23-8H23" transform={`rotate(${angle} 0 -8)`} stroke={`url(#${id})`} strokeWidth="5" />)}
      <circle cy="-8" r="7" fill="#ac8652" stroke="#dec28d" /><circle cy="-8" r="3" fill="#443627" />
      <path d="M-16 19H16M-21 25H21" stroke="#b09465" strokeWidth="2" />
    </>}
  </svg>;
}

/** Painted silhouettes share the same coordinates and hit targets as the simulation. */
export function EntityArtwork({ entity: e, room, orientation = "north" }: { entity: Entity; room: Room; orientation?: "north" | "south" }) {
  const boss = e.role === "echo";
  const character: SceneCharacter | null = e.role === "player" ? "player" : boss ? "echo" : isKevin(room, e) ? "kevin" : isMilo(room, e) || isMiloEcho(room, e) ? "milo" : isNell(room, e) ? "nell" : e.role === "observer" ? "witness" : e.role === "captive" && room.family === "tribunal" ? "last-witness" : null;
  const cast = e.role === "guardian" ? guardianCast(room.family) : null;
  const enemy = cast ? getEnemyArt(cast.type, cast.room) : null;
  const crop = enemy ? (enemy.sprite?.crop ?? enemy.crop).split(" ").map(Number) : null;
  const dimensions = character ? CHARACTER_ART_SCALE[character] : cast && crop ? { height: cast.species === "Goblin" ? 112 : cast.species === "Orc" ? 210 : 180, aspect: crop[2] / crop[3] }
    : e.role === "distraction" ? PROP_SCALE.bell : e.role === "light" ? PROP_SCALE.brazier : e.role === "relay" ? PROP_SCALE.relay : e.role === "cover" ? PROP_SCALE.cover : e.role === "exit" ? PROP_SCALE.exit : e.role === "evidence" ? PROP_SCALE.evidence : { height: 170, aspect: .55 };
  const h = dimensions.height * 73 / CHARACTER_SCALE.player.height, w = h * dimensions.aspect;
  const size = { x: -w / 2, y: 19 - h, w, h };
  let artwork;
  if (character) artwork = <CastSprite character={character} orientation={orientation} />;
  else if (cast) artwork = <EnemySprite type={cast.type} room={cast.room} />;
  else if (e.role === "distraction" && !["bell", "tribunal", "echo"].includes(room.family)) artwork = <Mechanism family={room.family} />;
  else if (e.role === "evidence") artwork = <svg viewBox="-30 -34 60 65" aria-hidden="true"><path d="M-21-26 16-30 24 18 -16 26Z" fill="#d0b788" stroke="#695337" strokeWidth="2" /><path d="M-13-18 10-21M-11-12 12-15M-10-6 5-8" stroke="#725c41" strokeWidth="2" /><circle cx="5" cy="10" r="9" fill="#863b45" stroke="#d39a77" /><path d="M5 4 9 10 5 16 1 10Z" fill="none" stroke="#e7b889" /></svg>;
  else artwork = <AtlasSprite part={e.role === "captive" ? "cartographer" : e.role === "distraction" ? "bell" : e.role === "light" ? "brazier" : e.role as "relay" | "cover" | "exit"} />;
  return <g pointerEvents="none">
    <ellipse cy="19" rx={Math.max(5, Math.min(34, w * .32))} ry={Math.max(3, Math.min(8, w * .12))} fill="#000" opacity=".65" />
    {e.role === "player" && <ellipse cy="19" rx="24" ry="11" fill="#8ce0c32a" stroke="#9ce9cb" strokeWidth="1.6" />}
    {boss && <ellipse cy="19" rx="34" ry="15" fill="#bb546733" stroke="#e29a9f" />}
    <svg x={size.x} y={size.y} width={size.w} height={size.h} className={`${styles.spriteFrame} ${boss ? styles.echoSprite : ""}`} data-sprite-role={e.role} opacity={isMiloEcho(room, e) ? .72 : 1}>{artwork}</svg>
    {e.role === "player" && <RookSprite x={-48} y={-48} size={23} />}
    {e.role === "captive" && !e.freed && <path d="M-16 13Q0 29 16 13M-17 11V18M17 11V18" stroke="#d8bc86" strokeWidth="2" fill="none" />}
    {e.protected > 0 && <ellipse cy="6" rx="26" ry="30" fill="#b4ffdb0a" stroke="#a7f4d2" strokeWidth="1.7" strokeDasharray="5 4" />}
    {e.distracted > 0 && <text y="-53" textAnchor="middle" fill="#ffe0a0" stroke="#241b15" strokeWidth="3" paintOrder="stroke" fontSize="20">?</text>}
    {e.maxHp > 1 && e.hp < e.maxHp && <><rect x="-20" y="29" width="40" height="4" rx="2" fill="#151410" stroke="#0c0f11" strokeWidth="2" /><rect x="-20" y="29" width={40 * e.hp / e.maxHp} height="4" rx="2" fill={e.role === "player" ? "#9ae6c2" : "#e39b85"} /></>}
  </g>;
}

export function EntityPortrait({ entity, room }: { entity: Entity; room: Room }) {
  if (isMilo(room, entity)) return <MiloPortrait />;
  const label = entityName(room, entity);
  if (isMiloEcho(room, entity)) return <div className={styles.echoPortrait}><FacePortrait src={MILO_PORTRAIT} viewBox="0 0 1254 1254" label={label} /></div>;
  if (isKevin(room, entity)) return <KevinPortrait />;
  if (isNell(room, entity)) return <FacePortrait src={NELL_SPRITE} viewBox="330 0 500 500" label={label} />;
  if (entity.role === "observer") return <FacePortrait src={WITNESS_ART.src} width={WITNESS_ART.width} height={WITNESS_ART.height} viewBox={WITNESS_FACE} label={label} />;
  if (entity.role === "captive") return room.family === "tribunal"
    ? <FacePortrait src={LAST_WITNESS_SPRITE} viewBox="400 0 450 450" label={label} />
    : <FacePortrait src={MIND_ATLAS} width={1536} height={1024} viewBox="505 55 190 190" label={label} />;
  if (entity.role === "guardian" || entity.role === "echo") {
    const cast = guardianCast(room.family), boss = entity.role === "echo";
    const art = getEnemyArt(boss ? 3 : cast!.type, boss ? 31 : cast!.room);
    return <FacePortrait src={art.src} width={art.width} height={art.height} viewBox={boss ? "650 45 400 400" : GUARDIAN_FACES[room.family as Exclude<Family, "echo">]} label={label} />;
  }
  if (entity.role === "player") return <FacePortrait src="/dungeon/adventurer-south.webp" width={480} height={499} viewBox="155 15 195 195" label={label} />;
  return <svg viewBox="-43 -67 86 109" className={styles.entityPortrait} aria-hidden="true"><EntityArtwork entity={entity} room={room} orientation="south" /></svg>;
}

export function RookPortrait() {
  return <div className={styles.rookPortrait}><Image src={ROOK_PORTRAIT} width={1254} height={1254} alt="Tilly, your fairy companion" sizes="(max-width: 760px) 76px, 104px" /></div>;
}

export function MiloPortrait() {
  return <div className={styles.rookPortrait}><Image src={MILO_PORTRAIT} width={1254} height={1254} alt={`${MILO.name}, the cartographer`} sizes="(max-width: 760px) 76px, 104px" /></div>;
}

const ACTION_ART: Partial<Record<Verb, string>> = { ATTACK: "/assets/loot/weapon-v1.webp", STORM: "/assets/relics/stormheart.webp", POTION: "/assets/loot/potion-v1.webp", PROTECT: "/assets/relics/iron-shell.webp", HIDE: "/assets/relics/black-mirror.webp", OBSERVE: RELIC_ART };
export function ActionArtwork({ verb }: { verb: Verb }) {
  const source = ACTION_ART[verb];
  return source ? <Image src={source} width={44} height={38} alt="" sizes="36px" className={styles.actionArtwork} /> : null;
}
