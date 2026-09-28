"use client";
import {useLayoutEffect,useRef,type ReactNode} from 'react';
import styles from './journey.module.css';

/** Reserve the actual dock height, including wrapped labels and safe areas. */
export function MobileActionDock({children}:{children:ReactNode}) {
 const ref=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
  const node=ref.current,main=node?.closest('main'),header=main?.querySelector('header');if(!node||!main)return;
  const update=()=>{
   main.style.setProperty('--action-dock-height',`${Math.ceil(node.getBoundingClientRect().height)}px`);
   if(header)main.style.setProperty('--mobile-header-height',`${Math.ceil(header.getBoundingClientRect().height)}px`);
  };
  update();const observer=new ResizeObserver(update);observer.observe(node);if(header)observer.observe(header);
  return()=>{observer.disconnect();main.style.removeProperty('--action-dock-height');main.style.removeProperty('--mobile-header-height');};
 },[]);
 return <nav ref={ref} className={styles.actionDock} aria-label="Room actions">{children}</nav>;
}
