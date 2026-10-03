import type {Thing, World} from './engine';
import {worksPowered} from './deep-rules';
import {foundryCooled} from './heart-rules';

export interface MachineArtState { asset: string; state: string; label: string; active?: boolean }
/** Read-only presentation: readiness, physical damage and actual power are distinct. */
export function machineArtState(t: Thing, w?: World): MachineArtState | null {
  const broken=t.tags.includes('broken'), open=t.tags.includes('open');
  switch(t.id) {
    case 'works-pump': return broken ? {asset:'works-pump-broken',state:'broken',label:'Broken'}
      : {asset:w&&worksPowered(w)?'works-pump-powered':'works-pump',state:w&&worksPowered(w)?'powered':'idle',label:w&&worksPowered(w)?'Water power flowing':'Repaired · no water power',active:!!w&&worksPowered(w)};
    case 'works-sluice': return broken ? {asset:'sluice-valve-broken',state:'broken',label:'Broken · passage drained'}
      : {asset:open?'sluice-valve-open':'sluice-valve',state:open?'open':'closed',label:open?'Open · passage drained':'Closed · passage flooded'};
    case 'lift-winch': return {asset:broken?'lift-winch-broken':'lift-winch',state:broken?'broken':'ready',label:broken?(w&&worksPowered(w)?'Winch broken · water lift ready':'Broken'):'Manual lift ready'};
    case 'foundry-forge': return {asset:broken?'foundry-forge-broken':'foundry-forge',state:broken?'broken':w&&foundryCooled(w)?'ready':'hot',label:broken?'Cracked':w&&foundryCooled(w)?'Cooled · ready to forge':'Repaired · needs cooling'};
    case 'foundry-basin': return {asset:t.tags.includes('wet')?'cooling-basin-filled':'cooling-basin',state:t.tags.includes('wet')?'filled':'dry',label:(broken?'Damaged · ':'')+(t.tags.includes('wet')?'Cooling water stored':'Empty basin')};
    case 'office-register': {
      const seal=w?.things.find(s=>s.id==='control-seal');
      const registered=!broken&&!!seal&&!seal.tags.some(tag=>tag==='broken'||tag==='burning')&&!!w?.attachments.some(a=>a.target===t.id&&a.material===seal.id&&a.mode==='brace');
      return {asset:broken?'emergency-register-broken':registered?'emergency-register-active':'emergency-register',state:broken?'broken':registered?'registered':'empty',label:broken?'Broken · no registered order':registered?'Seal fitted · order active':'No registered order',active:registered};
    }
    case 'heart-manifold': return {asset:open?'escape-manifold-open':'escape-manifold',state:open?'open':'closed',label:open?'Escape routes open':'Escape routes closed'};
    case 'heart-governor': return {asset:broken?'heart-governor-broken':open?'heart-governor':'heart-governor-stopped',state:broken?'broken':open?'running':'stopped',label:broken?'Permanently stopped':open?'Machinery running':'Stopped · can restart',active:open&&!broken};
    default: return null;
  }
}
