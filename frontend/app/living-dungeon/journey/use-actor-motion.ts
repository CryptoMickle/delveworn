"use client";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { movementFacing, movementOrientation, type Facing, type Orientation } from "../../dungeon/movement";
import { CHARACTER_ART_SCALE, MOUNTED_ART_SCALE, visibleActorHeight, sceneSize, type SceneCharacter } from "../scene-scale";
import { floorDistance, floorScale, walkDuration } from "./navigation";
import type { Point } from "./scene-layout";
import type { RoomBeat } from "./room-events";

type Heading = {facing: Facing; orientation: Orientation};
const initial: Heading = {facing:"right",orientation:"north"};
function towards(from:Point,to:Point,previous:Heading): Heading {
  const a={x:from.left,y:from.top},b={x:to.left,y:to.top};
  return {facing:movementFacing(a,b,previous.facing),orientation:movementOrientation(a,b,previous.orientation)};
}
export function useActorMotion(beat: RoomBeat | null, key: string, paused: boolean, figures: RefObject<Map<string,HTMLButtonElement>>, speed = 1) {
  const motion=useRef<Animation|null>(null), riderMotion=useRef<Animation|null>(null), headings=useRef<Record<string,Heading>>({});
  const [step,setStep]=useState<{key:string;heading:Heading;done:boolean}>({key:"",heading:initial,done:false});
  const route=beat?.route, actor=route ? beat!.target : null, rider=beat?.rider;
  useLayoutEffect(()=>{
    if(!route || route.length<2 || !actor) return;
    const node=figures.current.get(actor);if(!node)return;
    const lengths=[0];route.slice(1).forEach((p,i)=>lengths.push(lengths[i]+floorDistance(route[i],p)));
    let heading=headings.current[actor] ?? (actor === "safari-wildebeest" ? { ...initial, facing: "left" as const } : initial);
    const directions=route.slice(1).map((p,i)=>(heading=towards(route[i],p,heading)));
    const offsets=lengths.map(n=>n/lengths.at(-1)!),size=CHARACTER_ART_SCALE[actor as SceneCharacter];
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration=reduced?1:walkDuration(route);
    const animation=node.animate(route.map((p,i)=>({left:`${p.left}%`,top:`${p.top}%`,width:sceneSize({...size,height:visibleActorHeight(size.height*floorScale(p),p.top)}).width,zIndex:String(Math.round(p.top*10) + (rider ? 1 : 0)),offset:offsets[i]})),{duration,fill:"forwards",easing:"linear"});
    motion.current=animation;
    const riderNode=rider ? figures.current.get(rider) : undefined;
    const mounted=riderNode?.animate(route.map((p,i)=>{
      const height = visibleActorHeight(MOUNTED_ART_SCALE.height * floorScale(p), p.top);
      return {left:`${p.left}%`,top:`${p.top}%`,width:sceneSize({...MOUNTED_ART_SCALE, height}).width,zIndex:String(Math.round(p.top*10)),offset:offsets[i]};
    }),{duration,fill:"forwards",easing:"linear"});
    riderMotion.current=mounted ?? null;
    let raf=0,segment=-1;
    const tick=()=>{
      let next=0;const progress=Number(animation.currentTime ?? 0)/duration;
      while(next<directions.length-1 && progress>=offsets[next+1])next++;
      if(next!==segment){segment=next;headings.current[actor]=directions[next];setStep({key,heading:directions[next],done:false});}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    animation.onfinish=()=>{cancelAnimationFrame(raf);headings.current[actor]=directions.at(-1)!;setStep({key,heading:directions.at(-1)!,done:true});};
    return()=>{cancelAnimationFrame(raf);animation.onfinish=null;animation.cancel();if(motion.current===animation)motion.current=null;mounted?.cancel();if(riderMotion.current===mounted)riderMotion.current=null;};
  },[actor,route,key,figures,rider]);
  useLayoutEffect(()=>{for(const animation of [motion.current,riderMotion.current]) if(animation && animation.playState!=="finished") {animation.updatePlaybackRate(speed);if(paused)animation.pause();else animation.play();}},[paused,key,speed,actor,route,rider]);
  // A paused route is still a walk. Keep its leg artwork mounted so pause
  // freezes the existing pose instead of replacing it with a standing image.
  const moving=actor && !(step.key===key && step.done) ? actor : null;
  const headingFor=(id:string,point:Point): Heading => {
    const previous=headings.current[id] ?? (id === "safari-wildebeest" ? { ...initial, facing: "left" as const } : initial);
    if((id===actor || id===rider) && route) return step.key===key ? step.heading : towards(route[0],route[1],previous);
    return beat?.face?.[id] ? towards(point,beat.face[id],previous) : previous;
  };
  return {moving,headingFor};
}
