import type {Thing, World} from './engine';
import {roomDefinition} from './rooms';

/** Flexible lines offer another use for existing materials. Wood/barriers keep
 * their historical brace behaviour, including their exact replay wording. */
export const tyingMaterial = (w:World,t:Thing) => (w.living?.rules??0)>=7
  && t.tags.includes('flexible') && !t.tags.some(tag=>tag==='wooden'||tag==='barrier');

export function tiedOpenSupports(w:World) {
  return w.attachments.filter(a=>{
    const t=w.things.find(t=>t.id===a.material),target=w.things.find(t=>t.id===a.target);
    return a.mode==='brace' && t && tyingMaterial(w,t) && target && typeof target.room==='number'
      && (target.id==='works-sluice'||target.id===roomDefinition(target.room).door&&target.id!=='works-exit');
  });
}
export function tiedOpenMaterial(w:World,target:string):Thing|undefined {
  const support=tiedOpenSupports(w).find(a=>a.target===target);
  return support ? w.things.find(t=>t.id===support.material) : undefined;
}

export const TIED_SUPPORT_INSTRUCTIONS = `
An open current-room gate or turned works-sluice can also be tied in place with one real loose flexible line: brace(target,materials:[line id]). This extends the wooden-support rule. Open or turn it FIRST; tying never opens a closed route or repairs a machine. The line stays attached in that room, holds without Milo, and cannot be reused until detach(target:line id). Detaching or destroying it removes its support: a watcher may shut the gate, and an otherwise unsupported sluice springs back so water power stops. A closed or burning target cannot be tied open. Use only one support on a target. A rope tie does not replace a pump repair, authorise a control or silence a report. Preserve the player's choice of material; do not substitute a wooden wedge when they asked to tie a line.
`;
