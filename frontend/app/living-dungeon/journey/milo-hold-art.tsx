import type { World } from "./engine";
import { activeHold, holdingGate } from "./milo-help";
import { roomLayout } from "./scene-layout";
import styles from "./journey.module.css";

/** An occupied support is shown between the actual hands and gate. This does
 * not turn it into a loose floor prop or a permanent construction. */
export function MiloHoldArt({world}: {world: World}) {
  if(!activeHold(world) || world.helper!.phase !== "holding") return null;
  const item=world.things.find(t=>t.id===world.helper!.item)!;
  const layout=roomLayout(world), milo=layout.pointFor("milo"), gate=layout.pointFor(world.helper!.target!);
  const a={x:milo.left*10+(gate.left>=milo.left?24:-24),y:milo.top*6.67-42}, b={x:gate.left*10,y:gate.top*6.67-30};
  const held=holdingGate(world), rope=item.tags.includes("flexible"), path=`M${a.x} ${a.y} Q${(a.x+b.x)/2} ${(a.y+b.y)/2+(held?4:20)} ${b.x} ${b.y}`;
  const sluice=world.helper!.target==='works-sluice';
  return <svg className={styles.miloSupport} viewBox="0 0 1000 667" role="img" aria-label={sluice ? `Milo ${world.things.find(t=>t.id==='works-sluice')?.tags.includes('open')?'holds the sluice open':'is ready at the sluice'} with ${item.name}` : held ? `Milo holds the gate open with ${item.name}` : `Milo is ready at the gate with ${item.name}`} data-held-gate={held || undefined}>
    {rope ? <><path d={path} fill="none" stroke="#352719" strokeWidth="7"/><path d={path} fill="none" stroke="#c0a270" strokeWidth="4"/><path d={path} fill="none" stroke="#ead2a1" strokeWidth="1" strokeDasharray="3 5"/></> : <><path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} fill="none" stroke="#352719" strokeWidth="15"/><path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} fill="none" stroke="#a4804f" strokeWidth="10"/><path d={`M${a.x} ${a.y-2}L${b.x} ${b.y-2}`} stroke="#d1b077" strokeWidth="2"/></>}
    <circle cx={a.x} cy={a.y} r="5" fill="#d5b483" stroke="#60492e" strokeWidth="2"/>
  </svg>;
}
