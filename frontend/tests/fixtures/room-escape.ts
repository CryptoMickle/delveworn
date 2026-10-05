import {discoveryJourney,discoverySceneSave} from './discovery';
import {effect as e,proposal as p} from './journey';

/** A reproducible trapped state built entirely from legal recorded play. */
export function strandedRiverSave(){
 const run=discoveryJourney(discoverySceneSave('chest-open'));
 run.take('undercroft-hammer');run.take('undercroft-line');run.go(0);run.take('rope');
 run.act('discovery-wall','break','',['undercroft-hammer']);run.act('discovery-wall','descend','',['undercroft-line']);run.go(13);
 run.step(p([e({kind:'brace',target:'safari-return',materials:['rope']})]));run.go(0);
 run.step(p([e({kind:'detach',target:'undercroft-line'})]));run.step(p([e({kind:'consume',target:'undercroft-line'})]));
 run.go(13);run.step(p([e({kind:'detach',target:'rope'})]));run.step(p([e({kind:'consume',target:'rope'})]));
 run.take('safari-rope');run.step(p([e({kind:'consume',target:'safari-rope'})]));return run.save();
}
