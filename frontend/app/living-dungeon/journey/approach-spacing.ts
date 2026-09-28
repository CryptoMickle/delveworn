import type {World} from './engine';
import {roomLayout,type Point} from './scene-layout';
import {floorDistance} from './navigation';

export const spacingRules=(w:World)=>(w.living?.rules??0)>=11;
// Frozen v11 stopping geometry. Future artwork changes must not rewrite routes
// in saved history. Width includes the body, not transparent weapon margins.
const bodies:Record<string,{width:number;height:number}>={player:{width:13,height:27},gary:{width:9,height:17},milo:{width:7,height:16},kevin:{width:12,height:26},witness:{width:11,height:27},echo:{width:25,height:40}};
const rectangle=(id:string,p:Point)=>{const size=bodies[id]??bodies.player,scale=Math.min(1,.6+.4*Math.max(0,p.top-20)/15);return {left:p.left-size.width*scale/2,right:p.left+size.width*scale/2,top:p.top-size.height*scale,bottom:p.top};};
export function overlapFraction(a:{id:string;point:Point},b:{id:string;point:Point}) {
 const x=rectangle(a.id,a.point),y=rectangle(b.id,b.point),area=Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))*Math.max(0,Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top));
 return area/Math.min((x.right-x.left)*(x.bottom-x.top),(y.right-y.left)*(y.bottom-y.top));
}
export function crowdingAt(w:World,actor:string,point:Point) {
 const layout=roomLayout(w);return layout.people.filter(t=>t.id!==actor).reduce((sum,t)=>sum+overlapFraction({id:actor,point},{id:t.id,point:layout.pointFor(t.id)}),0);
}
const routeLength=(r:Point[])=>r.slice(1).reduce((sum,p,i)=>sum+floorDistance(r[i],p),0);
const portion=(route:Point[],limit:number)=>{
 const result=[route[0]];let left=limit;
 for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],gap=floorDistance(a,b);if(gap<=left){result.push(b);left-=gap;}else{result.push({left:a.left+(b.left-a.left)*left/gap,top:a.top+(b.top-a.top)*left/gap});break;}}
 return result;
};
/** A courier may stop a little earlier to stay visible, but must use at least
 * half its movement budget. This prevents permanent stalls behind a person. */
export function boundedApproach(w:World,actor:string,route:Point[],limit:number):Point[] {
 const full=portion(route,limit);
 if(!spacingRules(w)||routeLength(route)<=limit||crowdingAt(w,actor,full.at(-1)!)<.08)return full;
 const choices=[full];
 for(let distance=limit-1;distance>=limit/2;distance--)choices.push(portion(route,distance));
 const score=(r:Point[])=>Math.max(0,crowdingAt(w,actor,r.at(-1)!)-.04)*100+limit-routeLength(r);
 return choices.map(route=>({route,cost:score(route)})).sort((a,b)=>a.cost-b.cost)[0].route;
}
/** Prefer a short, clear stopping point among routes already checked for floor
 * access and reach. Never move a rendered sprite away from its actual feet. */
export function chooseApproach(w:World,actor:string,routes:Point[][],alreadyClose=false,stepLimit?:number):Point[]|null {
 const layout=roomLayout(w),start=layout.pointFor(actor),others=layout.people.filter(t=>t.id!==actor).map(t=>({id:t.id,point:layout.pointFor(t.id)}));
 const score=(r:Point[])=>{
  const end=r.at(-1)??start;
  const stop=stepLimit&&r.length?boundedApproach(w,actor,r,stepLimit).at(-1)!:end;
  const overlap=others.reduce((sum,t)=>sum+overlapFraction({id:actor,point:end},t)+(stepLimit?overlapFraction({id:actor,point:stop},t):0),0);
  return routeLength(r)+Math.max(0,overlap-.04)*100;
 };
 return [...(alreadyClose?[[]]:[]),...routes].map(route=>({route,cost:score(route)})).sort((a,b)=>a.cost-b.cost)[0]?.route??null;
}
