import {newSideSave} from '../../app/living-dungeon/journey/side-trip';
import {departureProposal,restoreSave} from '../../app/living-dungeon/journey/engine';
import {placementStep} from './object-placement';
import {effect,proposal} from './journey';
export const doorTravelSave=()=>placementStep(newSideSave(),proposal([effect({kind:'move',target:'supply-key',place:'player'})]));
export const enterAlcove=()=>departureProposal(restoreSave(doorTravelSave())!,5);
