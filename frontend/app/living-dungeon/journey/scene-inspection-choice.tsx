"use client";
import {characterName} from "../character-identity";
import {useEffect,useRef} from 'react';
import type {Thing} from './engine';
import styles from './journey.module.css';

/** A short on-room choice, only when the tapped artwork overlaps another target. */
export function SceneInspectionChoice({things,onSelect,onDismiss}:{things:Thing[];onSelect:(id:string)=>void;onDismiss:()=>void}){
  const first=useRef<HTMLButtonElement>(null);
  useEffect(()=>{first.current?.focus({preventScroll:true});},[]);
  return <section className={styles.inspectionChoice} role="group" aria-label="Choose what to inspect" onClick={event=>event.stopPropagation()} onKeyDown={event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onDismiss();}
  }}>
    <div className={styles.inspectionChoiceHeading}><span>Look closer</span><button onClick={onDismiss} aria-label="Cancel inspection choice">×</button></div>
    <div className={styles.inspectionOptions}>{things.map((thing,index)=><button key={thing.id} ref={index===0?first:undefined} onClick={()=>onSelect(thing.id)} aria-label={`Inspect ${characterName(thing)}`}>{characterName(thing)}</button>)}</div>
  </section>;
}
