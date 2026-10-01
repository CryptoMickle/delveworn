import type {Thing, World} from './engine';
import {deeperJourney} from './side-trip';
import {heartJourney} from './heart-rooms';
import {roomDefinition} from './rooms';
import {itemOwner} from './item-agreements';
import {sluiceHeld, worksPowered} from './deep-rules';
import {tiedOpenMaterial} from './tied-support';
import {foundryCooled, forgeReady, sealAuthority, heartStopped, escapeRoutesOpen} from './heart-rules';

const thing = (w:World, id:string) => w.things.find(t => t.id === id);
const fitted = (w:World, id:string) => w.attachments.some(a => a.target === id && a.mode === 'brace');

/** Read-only presentation: never replace the descriptions stored in replayed worlds. */
export function chapterItemLocation(w:World, id:string, label:string):string {
  const item = thing(w,id);
  if (!item) return `${label} is no longer available as a separate item.`;
  const attachment = w.attachments.find(a => a.material === id);
  const link = w.living?.links.find(a => a.material === id);
  const target = attachment?.target ?? link?.target;
  if (target) {
    const host = thing(w,target);
    return `${label} is ${attachment ? 'fitted' : 'attached'} to ${host?.name ?? 'another object'}${typeof host?.room === 'number' ? ` in ${roomDefinition(host.room).name}` : ''}.`;
  }
  if (item.room === 'party' && item.place === 'player') return `You carry ${label.toLowerCase()}.`;
  if (item.room === 'party' && item.place === 'milo') return `Milo carries ${label.toLowerCase()}.`;
  const holder = thing(w,item.place);
  if (holder?.kind === 'person') return `${holder.name} carries ${label.toLowerCase()}.`;
  return `${label} is lying in ${typeof item.room === 'number' ? roomDefinition(item.room).name : 'the room'}.`;
}

export function chapterItemOwnership(w:World, id:string, label:string):string {
  if (!thing(w,id)) return '';
  const owner = itemOwner(w,id);
  if (owner === 'player') return `${label} belongs to you.`;
  if (owner) return `${label} belongs to ${thing(w,owner)?.name ?? owner}.`;
  return '';
}

export function chapterDescription(w:World, t:Thing):string | null {
  if (!deeperJourney(w)) return null;
  switch (t.id) {
    case 'thud':
      return `An orc the dungeon calls a beast. He values his freedom. ${t.tags.includes('bound') ? 'He is bound.' : 'He is free of restraints.'} ${chapterItemLocation(w,'pens-harness','The hauling harness')}`;
    case 'pens-harness':
      return 'A strong flexible hauling harness. It can repair the manual lift winch or serve another construction. A fitted harness must be detached before it can be reused.';
    case 'works-pump':
      return t.tags.includes('broken')
        ? 'The pump is broken. Repair it with one loose wooden part and a carried metal tool or working lever.'
        : worksPowered(w) ? 'The repaired pump is sending water power to the Old Lift.'
        : 'The pump is repaired, but no water power reaches the lift. The sluice must stay turned to drive it.';
    case 'works-sluice':
      if (t.tags.includes('broken')) return 'The damaged sluice drains the passage. It can no longer be turned to send power to the lift.';
      if (!t.tags.includes('open')) return 'The sluice is closed. Floodwater fills the passage. Turn it to drain the route; a wedge, a tied line or Milo’s help can hold it there.';
      if (tiedOpenMaterial(w,t.id)) return 'The sluice wheel is tied in place. The passage stays drained, and a repaired pump can power the lift. Untying the line removes this support.';
      return fitted(w,t.id) ? 'The sluice is wedged open. The passage stays drained, and a repaired pump can power the lift.'
        : sluiceHeld(w) ? 'Milo is holding the sluice open. The passage stays drained while he keeps holding it.'
        : 'The sluice is turned and the water is lowering. It will spring back after this turn unless it is held, wedged or tied in place.';
    case 'lift-winch':
      return t.tags.includes('broken')
        ? `The manual winch is broken. Repair it with a strong flexible part, or metal salvage and a carried tool.${worksPowered(w) ? ' Water power already drives the lift.' : ''}`
        : 'The repaired manual winch can raise the lift without water power. Removing its fitted part stops it again.';
  }
  if (!heartJourney(w)) return null;
  switch (t.id) {
    case 'foundry-forge':
      if (t.tags.includes('broken')) return foundryCooled(w)
        ? 'The forge is cracked, but its fittings are cool. Repair it with one loose metal patch and a carried metal tool. The patch stays fitted; the tool is not consumed.'
        : 'The forge is cracked and its fittings are hot. Cool them with water from the working waterworks or a measure poured into the basin, then fit a loose metal patch with a carried metal tool.';
      return forgeReady(w)
        ? 'The forge is repaired and cool enough to work. With a carried metal tool and loose materials, you can shape a heat guard or heavy pry bar. Removing the fitted patch breaks the forge again.'
        : 'The forge is repaired, but its fittings need cooling before you can work. Supply water from the works or pour a measure into the basin.';
    case 'foundry-basin':
      return `${t.tags.includes('wet') ? 'The basin holds cooling water. It keeps the forge’s fittings cool until the forge is damaged again.' : 'The basin is dry. One measure of water here will cool the forge’s fittings.'}${worksPowered(w) ? ' The working waterworks already supply cooling.' : ''}`;
    case 'foundry-water':
      return `${t.water ?? 0} water ${t.water === 1 ? 'measure remains' : 'measures remain'} in this flask. It has no refill here; any remaining water can be used here or carried elsewhere.`;
    case 'overseer':
      return `A territorial administrator who wants the machinery kept under control. ${chapterItemOwnership(w,'control-seal','The control seal')} ${chapterItemLocation(w,'control-seal','The control seal')}`;
    case 'control-seal':
      return `${chapterItemOwnership(w,t.id,'The control seal')} ${t.tags.some(tag => tag === 'broken' || tag === 'burning') ? 'It is damaged and cannot authorise the Heart’s controls.' : 'Carry it, or fit it into the intact emergency register, to authorise the Heart’s controls.'}`;
    case 'office-register':
      if (t.tags.includes('broken')) return 'The wired register is broken and cannot authorise the Heart. An intact seal carried by you or Milo can still grant control.';
      return fitted(w,t.id)
        ? sealAuthority(w) ? 'The intact control seal is fitted. The wired register authorises the Heart’s controls. Detach the seal before carrying it elsewhere.'
          : 'A seal is fitted, but it is damaged. The register is not authorising the Heart’s controls.'
        : 'The wired register has no seal fitted. Fit the actual intact control seal to authorise the Heart’s controls from here. It sends an order; Witness reports do not travel through it.';
    case 'heart-manifold':
      return `${escapeRoutesOpen(w) ? 'The manifold is open. Emergency routes from the Works, Pens, Foundry and Office lead to the surface.' : 'The manifold is closed. The emergency escape routes are closed.'} Operating it needs seal authority, a carried heat guard or cooling from the waterworks. It does not release restraints or stop the machinery.`;
    case 'heart-governor':
      if (t.tags.includes('broken')) return 'The governor is broken. The machinery is permanently stopped and cannot be restarted. The escape manifold still controls the emergency routes separately.';
      return `${heartStopped(w) ? 'The governor is closed. The machinery is stopped and can be restarted.' : 'The governor is open. The machinery is running.'} Operate it with seal authority or a carried heat guard. A forged heavy pry bar can break it permanently in a risky attempt.`;
    default: return null;
  }
}

export function chapterRoomStory(w:World):string | null {
  if (!deeperJourney(w)) return null;
  const ids:Record<number,string[]> = {6:['works-sluice','works-pump'],7:['thud'],8:['lift-winch'],9:['foundry-forge'],10:['overseer'],11:['heart-manifold','heart-governor']};
  const descriptions = (ids[w.room] ?? []).flatMap(id => {
    const t = thing(w,id), description = t && chapterDescription(w,t);
    return description ? [description] : [];
  });
  return descriptions.length ? descriptions.join(' ') : null;
}
