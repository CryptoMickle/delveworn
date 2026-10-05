import {opponents,journeyLost} from './combat';
import type {World} from './engine';

/** Read-only current navigation help. Historical action and journal wording
 * stays untouched; a route must first fail its authoritative checked proposal. */
export function exitBlockerMessage(world:World,destination:number,reason:string):string {
 if(world.won||journeyLost(world)||world.things.find(t=>t.id==='player')?.tags.includes('bound'))return reason;
 if(opponents(world).length)return "An enemy is fighting you. Retreat, distract, persuade or subdue them before travelling.";
 if(!world.discovery)return reason;
 const local=world.things.find(t=>t.id==='player');
 if(local?.tags.includes('bound')||/fighting|defeat|ended|already out/i.test(reason))return reason;
 if(world.room===0&&destination===13&&/discovery object|safety line|supply hatch/i.test(reason)) {
  const opened=world.things.find(t=>t.id==='discovery-wall')?.tags.includes('broken');
  return opened?'The wall opening reaches a short landing ledge. Secure a flexible safety line for descent, or choose a risky short drop.':'The weak wall is still closed. Break it with a carried metal tool or working lever, then secure a safety line or risk the short drop.';
 }
 if(world.room===0&&destination===14&&/discovery object|safety line|supply hatch/i.test(reason))return 'The carved mouth is still closed. Read its hinge clue, then open it with a carried metal tool or working lever, or secure a flexible line for a climb.';
 if(world.room===13&&destination===0&&/discovery object|safety line|supply hatch|return across the river/i.test(reason))return world.discovery.riverSide==='bank'?'Cross back to the landing ledge before climbing upstairs. An intact secured crossing can be reused.':'The return has lost its safety line. Secure a new flexible line, or risk scrambling up the short ledge without one.';
 if(world.room===14&&destination===0&&/discovery object|safety line|supply hatch/i.test(reason))return 'The mouth passage has lost its safety line. Secure a new flexible line here to reopen the climb back.';
 return reason;
}
