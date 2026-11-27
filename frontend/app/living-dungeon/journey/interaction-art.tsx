import type { CSSProperties } from 'react';
import type { RoomBeat } from './room-events';
import type { World } from './engine';
import { LoosePropArt } from './prop-art';
import { interactionAnchors, interactionLandingSize, interactionMaterialWidth } from './interaction-presentation';
import styles from './interaction-art.module.css';

/** A short rendering of a committed interaction. No timers or simulation writes. */
export function InteractionArt({ beat, world }: { beat: RoomBeat; world: World }) {
  const action = beat.interaction;
  if (!action || action.kind === 'conversation' || action.kind === 'read' || action.kind === 'contact') return null;
  const { from, to } = interactionAnchors(beat, world);
  const materials = action.materials ?? (beat.item ? [beat.item] : []);
  const moving = action.kind === 'handover' || action.kind === 'place';
  const working = ['tool', 'repair', 'gate', 'wrap', 'smother', 'consume'].includes(action.kind);
  const materialPoint = action.kind === 'pour' ? from : working ? to : from;
  const variables = {
    '--from-left': `${from.left}%`, '--from-top': `${from.top}%`,
    '--to-left': `${to.left}%`, '--to-top': `${to.top}%`,
    '--tool-turn': `${to.left < from.left ? -1 : 1}`,
  } as CSSProperties;
  return <div className={styles.interaction} style={variables} aria-hidden="true"
    data-interaction-motion={action.kind} data-interaction-source={action.actor} data-interaction-target={action.target}>
    {action.kind === 'pour' && materials.some(item => item.water !== undefined) && <svg className={styles.stream} viewBox="0 0 1000 667" preserveAspectRatio="none">
      <path className={styles.water} d={`M${from.left * 10 + (to.left < from.left ? -12 : 12)} ${from.top * 6.67 - 2} Q${(from.left + to.left) * 5} ${from.top * 6.67 + 14} ${to.left * 10} ${to.top * 6.67}`} />
      <ellipse className={styles.splash} cx={to.left * 10} cy={to.top * 6.67} rx="17" ry="6" />
    </svg>}
    {materials.slice(0, action.kind === 'craft' || action.kind === 'repair' ? 3 : 1).map((item, index) => {
      const landing = action.kind === 'place' ? interactionLandingSize(item, world) : undefined;
      return <div key={item.id}
      data-interaction-material={item.id} className={`${styles.material} ${moving ? action.gesture === 'fall' ? styles.fall : action.kind === 'place' ? styles.placed : styles.handoff : action.kind === 'pour' ? styles.jug : action.kind === 'craft' ? styles.ingredient : action.kind === 'repair' && !item.tags.includes('tool') ? styles.repairPart : working ? styles.tool : ''}`}
      style={{ left: `${materialPoint.left + (action.kind === 'repair' && item.tags.includes('tool') ? 2 : 0)}%`, top: `${materialPoint.top - (action.kind === 'repair' && item.tags.includes('tool') ? 1.5 : 0)}%`, width: `${landing?.width ?? interactionMaterialWidth(item)}%`, aspectRatio: landing?.aspect, '--ingredient-index': index, '--ingredient-shift': `${(index - 1) * 2}%` } as CSSProperties}>
      <LoosePropArt thing={item} world={world} />
    </div>;
    })}
    {action.kind === 'craft' && beat.item && <div className={`${styles.material} ${styles.finished}`} data-interaction-result={beat.item.id}
      style={{ left: `${to.left}%`, top: `${to.top}%`, width: `${interactionMaterialWidth(beat.item)}%` }}><LoosePropArt thing={beat.item} world={world}/></div>}
    {action.kind === 'repair' && <svg className={styles.stream} viewBox="0 0 1000 667" preserveAspectRatio="none"><g transform={`translate(${to.left * 10} ${to.top * 6.67})`}><g className={styles.workDust} fill="#c5b39b" opacity=".7"><circle cx="-10" cy="5" r="2"/><circle cx="12" cy="7" r="3"/><circle cx="4" cy="-5" r="2"/></g></g></svg>}
  </div>;
}
