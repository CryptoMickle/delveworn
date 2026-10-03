import {newHeartSave} from '../../app/living-dungeon/journey/side-trip';
import {restoreSave,travelProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {expandedStep,borrow,unlock,take} from './expanded-journey';
import {effect as e,proposal as p,loan,rescue,open} from './journey';

/** A new uninterrupted save, not a rewritten old ending or an injected world. */
export function creativeWorksSave():Save {
 let save=newHeartSave();save.runId='creative-materials-'+crypto.randomUUID();
 const step=(plan:Proposal)=>{save=expandedStep(save,plan);};
 const travel=(room:number)=>step(travelProposal(restoreSave(save)!,room));
 step(loan);step(rescue);travel(1);step(take('hammer'));step(borrow);step(unlock);travel(5);
 step(p(['spare-cord','spare-fabric','spare-slats'].map(target=>e({kind:'move',target,place:'player'}))));
 travel(1);step(p([e({kind:'move',target:'supply-key',place:'kevin'})]));
 step(p([e({kind:'repair',target:'stores-door',materials:['stores-boards']})]));travel(2);
 step(p([e({kind:'tag',target:'witness',tag:'friendly',enabled:true}),e({kind:'say',target:'witness',text:'I will keep your archive intact. I only want passage with Milo.'})],{risk:'uncertain'}));
 step(open('archive-door'));travel(3);
 step(p([e({kind:'tag',target:'echo',tag:'friendly',enabled:true}),e({kind:'say',target:'echo',text:'We are going below to see if we can make the machinery safe without smashing it.'})],{risk:'uncertain'}));
 step(open('echo-door'));travel(6);return save;
}
