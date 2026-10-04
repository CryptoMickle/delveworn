import type {Thing} from './engine';
import type {FunctionKind} from './living-world';
import {displayPropShape} from './prop-shape';

/** Artwork follows material/function, never the player's invented name. */
export function paintedMaterial(t:Thing, functions:readonly FunctionKind[]=[]):string {
  if(functions.includes('heat-guard'))return 'heat-guard';
  if(functions.includes('heavy-pry'))return 'pry-bar';
  const fixed:Record<string,string>={'archive-thud-record':'custody-record','lift-route-plan':'route-plan',key:'iron-key','supply-key':'supply-key',hammer:'smith-hammer',chalk:'chalk-stick','pens-harness':'leather-harness','pens-bar':'pry-bar','lift-salvage':'salvage-gear','foundry-patch':'repair-plate','foundry-metal':'iron-stock','foundry-tongs':'smith-tongs','control-seal':'control-seal'};
  if(fixed[t.id])return fixed[t.id];
  switch(displayPropShape(t,functions)) {
    case 'lure':return 'bell-lure';
    case 'lever':return 'improvised-lever';
    case 'brace':return 'improvised-brace';
    case 'screen':return t.tags.includes('cloth')?'improvised-screen':'timber-barrier';
    case 'wood':return 'timber-planks';
    case 'key':return 'supply-key';
    case 'tool':return 'smith-hammer';
    case 'chalk':return 'chalk-stick';
    case 'food':return 'ration-cheese';
    case 'rope':return 'cord-coil';
    case 'cloth':return 'folded-fabric';
    default:return t.tags.includes('metal')?'iron-stock':'material-bundle';
  }
}
