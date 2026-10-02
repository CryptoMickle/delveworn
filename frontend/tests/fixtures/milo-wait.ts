import {companyProposal} from '../../app/living-dungeon/journey/milo-company';
import { expandedSave } from './expanded-journey';
import {placementStep} from './object-placement';
import {departureProposal,restoreSave} from '../../app/living-dungeon/journey/engine';
import {waitHereProposal} from '../../app/living-dungeon/journey/milo-wait';
import {effect as e} from './journey';
let cached:ReturnType<typeof expandedSave>|undefined;
export function miloWaitSave(){if(!cached){const s=expandedSave('archive',false);cached=placementStep(s,departureProposal(restoreSave(s)!,1));}return structuredClone(cached);}
export const waitThenArchive={...waitHereProposal(),understanding:'Milo, wait here while I go to the Listening Archive.',effects:[...waitHereProposal().effects,e({kind:'travel',target:'2'})]};

/** The pre-upgrade state from the reported bug: an old stay order, not wait-here. */
export function legacyMiloWaitSave(){return placementStep(miloWaitSave(),companyProposal('stay'));}
