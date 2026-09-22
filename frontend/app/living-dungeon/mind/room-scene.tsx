"use client";

import { useId, useRef, useState } from "react";
import type { Entity, Plan, Point, Preview, Run } from "./types";
import { EntityArtwork } from "./art";
import { entityName, guardianCast, isKevin, isMilo, isMiloEcho, isNell } from "./identities";
import { canSee, distance, passable, pathTo, playerEntity } from "./world";
import { roomCellSize, roomEntityFootpoint, roomFootpoint, wallEdges } from "./room-projection";
import styles from "./room-scene.module.css";

type Props = { onInspectStart?: () => void; run: Run; lens: boolean; selected: string | null; plan: Plan | null; preview: Preview | null; onSelect: (id: string) => void; onTile: (at: Point) => void; onKey: (event: React.KeyboardEvent) => void; onConnect: (from: string, to: string) => void };

export function RoomScene({ run, lens, selected, plan, preview, onSelect, onTile, onKey, onConnect, onInspectStart }: Props) {
  const id = useId().replaceAll(":", ""), viewport = useRef<HTMLDivElement>(null);
  const dragFrom = useRef<string | null>(null), connected = useRef(false);
  const [close, setClose] = useState(false), [overlap, setOverlap] = useState<string[]>([]);
  const room = run.room, player = playerEntity(room), cell = roomCellSize(room);
  const entities = room.entities.filter(e => e.active || ["light", "relay"].includes(e.role));
  const relay = entities.find(e => e.role === "relay"), boss = entities.find(e => e.role === "echo");
  const reports = relay?.active ? entities.filter(e => e.hp > 0 && (e.role === "observer" || e.intent === "report")).flatMap(witness => {
    const route = pathTo(room, witness, relay, true);
    if (!route.length && distance(witness, relay) > 1) return [];
    const pending = run.reports.some(r => r.room === room.index && r.originator.endsWith(`:${witness.id}`) && r.delivered === null && !r.intercepted);
    return [{ witness, route: [witness, ...route, relay], pending }];
  }) : [];
  const painting = room.family === "archive" ? "archive-room-v1" : ["garden", "reservoir"].includes(room.family) ? "overgrown-room-v1" : ["tribunal", "echo"].includes(room.family) ? "echo-room-v1" : "milo-room-v1";
  const witnesses = entities.filter(e => ["guardian", "captive", "observer", "echo"].includes(e.role));
  const point = (at: Point) => "id" in at ? roomEntityFootpoint(room, at as Entity) : roomFootpoint(room, at);
  const points = (route: Point[]) => route.map(at => { const p = point(at); return `${p.x},${p.y}`; }).join(" ");
  const steps = preview?.steps ?? [];
  const moves = run.facts.filter(f => f.room === room.index && f.actor === "player" && f.operation?.verb === "MOVE").slice(-2);
  const orientation = moves.length && moves.at(-1)!.at.y > (moves.length > 1 ? moves[0].at.y : 6) ? "south" : "north";
  const action = run.facts.findLast(f => f.room === room.index && f.tick === run.tick && f.operation && !["MOVE", "OBSERVE"].includes(f.operation.verb));
  const actionTarget = action?.operation?.target ? room.entities.find(e => e.id === action.operation!.target) : null;
  const light = room.entities.find(e => e.role === "light");
  const targets = overlap.map(key => entities.find(e => e.id === key)).filter((e): e is Entity => !!e);
  function choose(e: Entity) {
    if (connected.current) { connected.current = false; return; }
    onInspectStart?.();
    const here = entities.filter(other => other.x === e.x && other.y === e.y);
    if (here.length > 1) setOverlap(here.map(other => other.id));
    else { setOverlap([]); onSelect(e.id); }
  }
  function zoom() {
    const next = !close; setClose(next);
    requestAnimationFrame(() => {
      const el = viewport.current;
      if (el) {
        const focus = point(entities.find(e => e.id === selected) ?? player);
        el.scrollTo({ left: next ? focus.x / 1000 * el.scrollWidth - el.clientWidth / 2 : 0, top: next ? focus.y / 667 * el.scrollHeight - el.clientHeight / 2 : 0, behavior: "instant" });
      }
    });
  }
  const shortName = (e: Entity) => e.role === "player" ? "YOU" : e.role === "guardian" ? guardianCast(room.family)?.name.split(" ")[0].toUpperCase() : e.role === "captive" ? isMilo(room, e) ? "MILO" : isKevin(room, e) ? "KEVIN" : isNell(room, e) ? "NELL" : isMiloEcho(room, e) ? "MILO" : entityName(room, e).replace(/^The /, "").toUpperCase() : e.role === "observer" ? "WITNESS" : e.role === "echo" ? "ECHO" : e.role === "distraction" ? e.id === "resonator" ? "RESONATOR" : room.family === "bell" ? "BELL" : "SOUND" : e.role === "light" ? room.light ? "LIGHT" : "LIGHT OUT" : e.role === "cover" ? "COVER" : e.role === "exit" ? "EXIT" : e.role === "relay" ? e.active ? "CONDUIT" : "CLOSED" : "SEAL";
  const items = [...room.walls.map(at => ({ kind: "wall" as const, at, key: `wall-${at.x}-${at.y}` })), ...entities.map(e => ({ kind: "entity" as const, at: e, key: e.id }))].sort((a, b) => a.at.y - b.at.y || Number(a.kind === "entity") - Number(b.kind === "entity") || a.at.x - b.at.x || a.key.localeCompare(b.key));
  return <div className={styles.room} data-testid="painted-room">
    <div className={styles.cameraTools}><span>{close ? "Scroll to look around" : "Select someone or something in the room"}</span><button onClick={zoom} aria-pressed={close}>{close ? "Whole room" : "Closer view"}</button></div>
    <div ref={viewport} className={styles.viewport}>
      <svg className={`${styles.scene} ${close ? styles.close : ""}`} viewBox="0 0 1000 667" data-movement-surface role="group" aria-label="Dungeon floor. When focused, use WASD or arrow keys to move. Tab to a figure and press Enter to inspect." tabIndex={0} onKeyDown={onKey} onPointerUp={event => {
        const target = (event.target as Element).closest("[data-entity]")?.getAttribute("data-entity");
        if (lens && !close && dragFrom.current && target && dragFrom.current !== target) { connected.current = true; onConnect(dragFrom.current, target); }
        dragFrom.current = null;
      }} onPointerCancel={() => { dragFrom.current = null; }} data-scene-view="room">
        <defs>
          <radialGradient id={`${id}-light`}><stop stopColor="#ffce84" stopOpacity=".32" /><stop offset="1" stopColor="#f6ab60" stopOpacity="0" /></radialGradient>

        </defs>
        <image href={`/living-dungeon/${painting}.webp`} data-room-art={room.family} width="1000" height="667" preserveAspectRatio="none" pointerEvents="none" />
        <rect width="1000" height="667" fill="#06151f" opacity={room.light ? 0 : .62} className={styles.shade} pointerEvents="none" />
        {light && room.light && <ellipse cx={point(light).x} cy={point(light).y} rx="240" ry="160" fill={`url(#${id}-light)`} pointerEvents="none" />}
        {Array.from({ length: room.height - 2 }, (_, row) => Array.from({ length: room.width - 2 }, (_, col) => {
          const at = { x: col + 1, y: row + 1 }, p = point(at);
          if (!passable(room, at)) return null;
          const shadow = lens && room.shadows.some(s => s.x === at.x && s.y === at.y);
          const seen = lens && witnesses.some(w => canSee(room, w, at, run.player.hiddenUntil >= run.tick));
          return <g key={`${at.x},${at.y}`} data-cell={`${at.x},${at.y}`} className={styles.floor} onClick={() => { setOverlap([]); onTile(at); }}>
            <rect x={p.x - cell.width / 2} y={p.y - cell.height / 2} width={cell.width} height={cell.height} fill={seen ? "#efb86b35" : "transparent"} stroke={lens ? "#eed9a222" : "none"} data-visible-to-witness={seen || undefined} />
            {shadow && <path d={`M${p.x - 9} ${p.y - 9}a12 12 0 1 0 15 17 14 14 0 0 1-15-17`} fill="#bce3eb" stroke="#163748" strokeWidth="2" pointerEvents="none" />}
            <ellipse cx={p.x} cy={p.y} rx="20" ry="10" fill="none" stroke="#e5d9aa" className={styles.floorHint} pointerEvents="none" />
          </g>;
        }))}
        {room.hazards.map((at, i) => { const p = point(at); return <g key={i} transform={`translate(${p.x} ${p.y})`} pointerEvents="none" data-hazard={`${at.x},${at.y}`}><ellipse rx="33" ry="18" fill="#ec86592b" stroke="#f1ae71" strokeWidth="2" /><path d="M5-18-8 1H6L-5 19" stroke="#ffe2a5" strokeWidth="3" fill="none" /></g>; })}
        {boss?.active && <g transform={`translate(${point(boss).x} ${point(boss).y})`} fill="none" stroke="#db9da1" pointerEvents="none"><ellipse rx="74" ry="34" strokeDasharray="4 7" /><ellipse rx="63" ry="27" />{room.components.map((component, i) => <path key={component.id} data-boss-component={component.id} transform={`rotate(${i * 360 / room.components.length})`} d="M0-39 7-32 0-25-7-32Z" fill="#edb99a" />)}</g>}
        {lens && reports.map(({ witness, route, pending }) => <polyline key={witness.id} data-report-route={witness.id} data-report-pending={pending} points={points(route)} fill="none" stroke="#e6afed" strokeWidth={pending ? 4 : 3} strokeDasharray={pending ? undefined : "4 8"} pointerEvents="none" />)}
        {plan && steps.length > 0 && <g pointerEvents="none"><polyline points={points([player, ...steps.map(s => s.to)])} fill="none" stroke="#102a23" strokeWidth="9" /><polyline points={points([player, ...steps.map(s => s.to)])} fill="none" stroke="#c4ffe0" strokeWidth="4" strokeDasharray="7 7" /><ellipse cx={point(steps.at(-1)!.to).x} cy={point(steps.at(-1)!.to).y} rx="26" ry="13" fill="#b8f4d133" stroke="#d2ffe6" strokeWidth="2" /></g>}
        {items.map(item => {
          const p = point(item.at);
          if (item.kind === "wall") {
            const edge = wallEdges(room, item.at), x = p.x - cell.width / 2, y = p.y - cell.height / 2, w = cell.width, h = cell.height, rise = 30;
            // Slice each connected vertical wall at its floor row for correct figure occlusion.
            let start = item.at.y, end = item.at.y;
            while (room.walls.some(at => at.x === item.at.x && at.y === start - 1)) start--;
            while (room.walls.some(at => at.x === item.at.x && at.y === end + 1)) end++;
            return <svg key={item.key} data-wall={`${item.at.x},${item.at.y}`} x={x - 3} y={y - rise} width={w + 10} height={h + (edge.south ? rise : 0)} viewBox={`0 ${(item.at.y - start) * h} ${w + 10} ${h + (edge.south ? rise : 0)}`} preserveAspectRatio="none" pointerEvents="none">
              <svg width={w + 10} height={(end - start + 1) * h + rise} viewBox="270 80 570 1300" preserveAspectRatio="none"><image href="/living-dungeon/milo-partition-v1.webp" width="1095" height="1437" /></svg>
            </svg>;
          }
          const e = item.at as Entity, chosen = selected === e.id, actor = ["player", "guardian", "captive", "observer", "echo"].includes(e.role);
          return <g key={e.id} className={styles.figure} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} data-figure={e.id}>
            <rect role="button" tabIndex={0} aria-label={`${entityName(room, e)}${e.freed ? ", free" : ""}`} aria-pressed={chosen} data-entity={e.id} data-position={`${e.x},${e.y}`} x={e.role === "echo" ? -60 : -43} y={e.role === "echo" ? -142 : actor ? -112 : -82} width={e.role === "echo" ? 120 : 86} height={e.role === "echo" ? 182 : actor ? 154 : 116} rx="15" fill="transparent" onPointerDown={() => { dragFrom.current = e.id; connected.current = false; }} onClick={() => choose(e)} onKeyDown={event => {
              if (["Enter", " "].includes(event.key)) { event.preventDefault(); event.stopPropagation(); choose(e); }
            }} />
            <g pointerEvents="none" opacity={!e.active || e.role === "light" && !room.light ? .45 : 1}>
              {chosen && <ellipse rx="38" ry="18" fill="#f9d99618" stroke="#f5d495" strokeWidth="2.5" />}
              {e.role === "player" && run.player.hiddenUntil >= run.tick && <ellipse cy="-22" rx="39" ry="47" fill="#8ec9d51c" stroke="#a7e4e8" strokeDasharray="5 6" />}
              <g transform={e.role === "echo" ? "translate(0 -32) scale(1.65)" : actor ? "translate(0 -33) scale(1.75)" : "translate(0 -27) scale(1.42)"}><EntityArtwork entity={e} room={room} orientation={orientation} /></g>

            </g>
          </g>;
        })}
        {/* Labels remain legible when a taller foreground figure overlaps the back row. */}
        {entities.map(e => { const p = point(e), chosen = selected === e.id, actor = ["player", "guardian", "captive", "observer", "echo"].includes(e.role); return <g key={`label-${e.id}`} className={styles.figure} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} pointerEvents="none">
              {(actor || chosen || lens || e.role === "exit") && <text y="31" textAnchor="middle" fill={e.role === "player" ? "#caffdc" : "#f5e7c9"} stroke="#102019" strokeWidth="5" paintOrder="stroke" fontSize={shortName(e)!.length > 12 ? "17" : actor ? "23" : "19"} fontWeight="600">{shortName(e)}</text>}
              {(e.role === "captive" || e.role === "echo" || lens && e.role === "guardian") && <text y="48" textAnchor="middle" fill="#e0ceaa" stroke="#122019" strokeWidth="4" paintOrder="stroke" fontSize="15">{e.role === "echo" ? "BOSS" : e.role === "guardian" ? guardianCast(room.family)?.species.toUpperCase() : e.freed ? "FREE" : isMiloEcho(room, e) ? "ECHO · BOUND" : "CAPTIVE · BOUND"}</text>}
        </g>; })}
        {steps.filter(s => s.operation.verb !== "MOVE").map((step, index) => { const p = point(step.to); return <g key={index} transform={`translate(${p.x+27} ${p.y-20})`} pointerEvents="none"><circle r="14" fill="#c8f0d9" stroke="#183b2b" strokeWidth="2" /><text y="5" textAnchor="middle" fill="#183b2b" fontSize="15" fontWeight="700">{index+1}</text></g>; })}
        {action && actionTarget && <g key={action.id} transform={`translate(${point(actionTarget).x} ${point(actionTarget).y})`} pointerEvents="none" data-effect={action.operation!.verb} className={styles.effect}>
          {["DISTRACT", "CREATE_NOISE"].includes(action.operation!.verb) ? <><ellipse rx="54" ry="30" fill="none" stroke="#ffe3a3" strokeWidth="3" /><ellipse rx="76" ry="44" fill="none" stroke="#ffe3a3" strokeWidth="2" /></>
          : action.operation!.verb === "STORM" ? <><path d="M-10-92 14-40-7-23 14 8" stroke="#c4eaff" fill="none" strokeWidth="8" /><path d="M-10-92 14-40-7-23 14 8" stroke="#fff7d8" fill="none" strokeWidth="3" /></>
          : action.operation!.verb === "ATTACK" ? <path d="M-43 10Q-15-58 41-44Q5-37-23 20" fill="#ffe0bdaa" stroke="#fff1cf" strokeWidth="3" />
          : action.operation!.verb === "RELEASE" ? <><path d="M-26-14l15 15M26-14 11 1" stroke="#ffefbb" strokeWidth="5" /><path d="M-8-14 0-29 8-14" stroke="#b0f4c7" fill="none" strokeWidth="3" /></>
          : action.operation!.verb === "EXTINGUISH_LIGHT" ? <ellipse cy="-36" rx="27" ry="42" fill="#9cb4bb33" />
          : <ellipse rx="46" ry="24" fill="none" stroke="#b7e8d0" strokeWidth="3" />}
        </g>}
      </svg>
    </div>
    {close && <p className={styles.mapNote}>Swipe or scroll inside the room to look around. Choose Whole room for the overview.</p>}
    {targets.length > 1 && <div className={styles.overlap} role="group" aria-label="Characters sharing this spot"><span>Who would you like to inspect?</span>{targets.map(e => <button key={e.id} onClick={() => { setOverlap([]); onSelect(e.id); }}>{entityName(room, e)}</button>)}<button onClick={() => setOverlap([])}>Close</button></div>}
    {plan && <p className={styles.mapNote}>{run.activePlan ? "Dashed line: the remaining route. You can pause or stop the plan." : "Dashed line: your plan. Nothing happens until you approve."}</p>}
  </div>;
}
