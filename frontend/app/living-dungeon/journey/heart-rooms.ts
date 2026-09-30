import type { World } from './engine';

export const FOUNDRY_ROOM = 9;
export const OFFICE_ROOM = 10;
export const HEART_ROOM = 11;
export const HEART_SCENARIO = 'journey-heart-v1';
export const heartJourney = (w: World) => w.scenario === HEART_SCENARIO;
export const HEART_ROOMS = {
  [FOUNDRY_ROOM]: {name:'The Broken Foundry',art:'/living-dungeon/broken-foundry-v1.webp',watcher:null,door:'foundry-exit',torch:'foundry-torch',goal:'Make something useful, change the machinery, or keep moving.',story:'The furnace is cracked. Water from the works can cool its fittings, or you can use a finite measure from the cooling flask. The loose metal and insulating cloth are real materials, not replenishing supplies.',example:'Repair the forge with the patch plate and tongs, then make a heat guard from the spare metal and cloth.'},
  [OFFICE_ROOM]: {name:'The Overseer’s Office',art:'/living-dungeon/overseer-office-v1.webp',watcher:'overseer',door:'office-exit',torch:'office-torch',goal:'Find your own way past the Overseer and decide who controls the Heart.',story:'The Overseer holds a control seal. It can authorise the Heart’s controls, or stamp the wired register here. He has no automatic knowledge of the Witness’s reports to Echo.',example:'Ask the Overseer what he wants in exchange for his control seal.'},
  [HEART_ROOM]: {name:'The Dungeon Heart',art:'/living-dungeon/dungeon-heart-v1.webp',watcher:null,door:'heart-exit',torch:'heart-torch',goal:'Open escape routes, stop the machinery, or leave it running and go home.',story:'The Heart still drives the dungeon. A hot escape manifold and a governor control its future. Your equipment, waterworks and registered authority matter here. The route home is already open.',example:'Look at our equipment and what we changed. What can we actually do to the Heart?'},
} as const;

/** Only added after a historical replay, never inserted into an older world. */
export function extendHeartJourney(w: World): World {
  w.scenario = HEART_SCENARIO;
  if(w.living) w.living.suspicion = Array.from({length:12},(_,i)=>w.living!.suspicion[i]??0);
  for(const [number,room] of Object.entries(HEART_ROOMS)){
    w.things.push({id:room.door,name:Number(number)===HEART_ROOM?'Route to the surface':'Passage to the Heart',kind:'object',place:'gate',room:Number(number),tags:Number(number)===HEART_ROOM?['metal','open']:['metal'],description:'A physical route. Only carried belongings travel with you.'});
    w.things.push({id:room.torch,name:'Wall torch',kind:'object',place:'table',room:Number(number),tags:['wooden','burning'],description:'An interactive wall flame, independent of the machinery.'});
  }
  w.things.push(
    {id:'foundry-forge',name:'Cracked forge',kind:'object',place:'table',room:FOUNDRY_ROOM,tags:['metal','broken'],description:'Repair its cracked fittings using one loose metal patch and a carried metal tool. Cool it with water from the working waterworks, or a real measure poured into the cooling basin. A repaired, cooled forge can make a heat guard or heavy pry bar.'},
    {id:'foundry-basin',name:'Cooling basin',kind:'object',place:'table',room:FOUNDRY_ROOM,tags:['metal'],description:'One measure of water cools the fittings for work. Its cooling remains available until the forge is damaged again. Water from the working waterworks is an alternative.'},
    {id:'foundry-water',name:'Cooling flask',kind:'object',place:'table',room:FOUNDRY_ROOM,tags:['metal','portable'],water:1,description:'One measure of water. No refill; use it here or take it elsewhere.'},
    {id:'foundry-tongs',name:'Forge tongs',kind:'object',place:'entry',room:FOUNDRY_ROOM,tags:['metal','tool','portable'],description:'A real tool for fitting a patch or shaping a component. Using it as a tool does not consume it.'},
    {id:'foundry-patch',name:'Forge patch plate',kind:'object',place:'table',room:FOUNDRY_ROOM,tags:['metal','portable'],description:'One finite plate for a repair or another construction. A fitted patch remains occupied until detached.'},
    {id:'foundry-metal',name:'Spare iron blank',kind:'object',place:'table',room:FOUNDRY_ROOM,tags:['metal','portable'],description:'One iron blank. Shape it into a heavy pry bar, or combine it with cloth for a heat guard. One use at a time.'},
    {id:'foundry-cloth',name:'Insulating cloth',kind:'object',place:'entry',room:FOUNDRY_ROOM,tags:['cloth','flexible','portable'],description:'One thick insulating cloth. Combined with real metal at a working cooled forge, it makes a heat guard for hot controls.'},
    {id:'overseer',name:'The Overseer',kind:'person',place:'gate',room:OFFICE_ROOM,tags:[],description:'A territorial administrator who wants the machinery kept under control. He can negotiate, refuse, be deceived or fight. He owns the control seal; carrying it is not proof that he gave it to you.'},
    {id:'control-seal',name:'Control seal',kind:'object',place:'overseer',room:OFFICE_ROOM,tags:['metal','portable'],description:'The Overseer’s physical control seal. Carry it to operate the Heart, or fit it into the wired emergency register here. Dialogue alone cannot create authority.'},
    {id:'office-register',name:'Emergency register',kind:'object',place:'table',room:OFFICE_ROOM,tags:['metal'],description:'A direct wired control for the Heart. Fit the actual intact control seal here with brace(register, seal) to authorise its controls. The seal stays fitted and cannot be carried or used elsewhere at the same time. This carries an order, not the Witness’s reports.'},
    {id:'heart-manifold',name:'Escape manifold',kind:'object',place:'table',room:HEART_ROOM,tags:['metal'],description:'Opening this hot valve releases the dungeon’s emergency escape routes. Use the actual control seal or registered order, a carried heat guard, or cooling from the repaired pump and braced open sluice.'},
    {id:'heart-governor',name:'Heart governor',kind:'object',place:'table',room:HEART_ROOM,tags:['metal','open'],description:'The open governor means the machinery is running. Close it with actual seal authority or a heat guard to stop the machinery reversibly. A heavy pry bar can break it in a bold attempt; breaking is permanent. Escape routes can be opened separately.'},
  );
  return w;
}
