'use client';
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Image from 'next/image';
import { ROOK_PORTRAIT } from '../mind/art';
import type { MobilePanel } from './mobile-sheet';
import styles from './room-mode.module.css';
const titles: Record<MobilePanel, string> = { rook: 'Your idea', inspect: 'Look closer', things: 'People & things', journal: 'Your journal', travel: 'Your journey', menu: 'Help & options' };
export function RoomMode({ camera, onCamera, scene, children, panel, panelContent, onPanel, onLeave, onVoice, onStopVoice, onInterrupt, onRetry, retryIn, voiceActive, voiceState, voiceError, heard, caption, outcome, notice, health, warning, introduction }: {
  camera:{zoom:number;x:number;y:number};onCamera:(value:{zoom:number;x:number;y:number})=>void;scene: ReactNode; children?: ReactNode; panel: MobilePanel | null; panelContent: ReactNode; onPanel: (panel: MobilePanel | null) => void; onLeave: () => void;
  onVoice: () => void; onStopVoice: () => void; onInterrupt: () => void; onRetry?: () => void; retryIn: number; voiceActive: boolean; voiceState: string; voiceError: string; heard: string; caption: string; outcome: string; notice: string;
  health: string; warning: string; introduction: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null), details = useRef<HTMLDivElement>(null), toolbar = useRef<HTMLElement>(null), controls = useRef<HTMLDivElement>(null);
  const [fullscreenError, setFullscreenError] = useState('');
  const escapeMode = useEffectEvent(()=>{onInterrupt();onPanel(null);});
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { escapeMode(); } };
    document.addEventListener('keydown', escape);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', escape); };
  }, []);
  // Text enlargement can wrap either bar. Keep the sheet above the actual
  // controls rather than assuming one fixed-height row.
  useEffect(() => {
    const update = () => {
      root.current?.style.setProperty('--room-toolbar-height', `${toolbar.current?.getBoundingClientRect().height ?? 48}px`);
      root.current?.style.setProperty('--room-controls-height', `${controls.current?.getBoundingClientRect().height ?? 67}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    if (toolbar.current) observer.observe(toolbar.current);
    if (controls.current) observer.observe(controls.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (panel) { details.current?.scrollTo(0, 0); details.current?.focus({ preventScroll: true }); } }, [panel]);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (root.current?.requestFullscreen) await root.current.requestFullscreen();
      else setFullscreenError('This browser keeps its own controls visible. The room still fills the available screen.');
    } catch { setFullscreenError('Fullscreen is unavailable here. You can keep playing in this room view.'); }
  }
  return <div ref={root} className={styles.roomMode} style={{"--room-zoom":camera.zoom,"--room-x":`${camera.x}%`,"--room-y":`${camera.y}%`} as CSSProperties} data-room-mode="immersive">
    <header ref={toolbar} className={styles.toolbar}><b>The Living Dungeon</b><span>{health}</span><button onClick={() => onPanel('menu')} aria-label="Help and options">Help</button><button onClick={fullscreen}>Fullscreen</button><button onClick={onLeave}>Page view</button>{voiceActive && <button onClick={onInterrupt} aria-label="Stop current action">Stop</button>}</header>
    <div className={styles.stage} tabIndex={0} aria-label="Room view and camera">{scene}<div className={styles.camera}><button onClick={()=>onCamera({...camera,zoom:Math.min(2,camera.zoom+.25)})} aria-label="Zoom in">+</button><button onClick={()=>onCamera({zoom:1,x:50,y:50})} aria-label="Show the whole room">Fit</button><button onClick={()=>onCamera({...camera,zoom:Math.max(1,camera.zoom-.25)})} aria-label="Zoom out">−</button></div></div>
    <section className={styles.readout} aria-label="What matters now">
      {warning && <p className={styles.warning}>{warning}</p>}{heard && <p className={styles.heard}>Heard: “{heard}”</p>}
      <p role="status">{notice || outcome || caption || 'Look around, then tell Tilly what you want to try.'}</p>
      {(voiceError || fullscreenError) && <p role="alert">{voiceError || fullscreenError}</p>}{onRetry && <button onClick={onRetry} disabled={retryIn>0}>{retryIn>0?`Retry in ${retryIn}s`:'Retry kept request'}</button>}
    </section>
    <div ref={controls} className={styles.controls}>
      <button className={styles.voice} onClick={voiceActive ? onStopVoice : onVoice} aria-label={voiceActive ? 'End voice mode' : 'Start voice play'} data-voice-state={voiceState}><Image src={ROOK_PORTRAIT} alt="" width={44} height={44}/><span>{voiceActive ? voiceState : 'Start voice play'}<small>{voiceActive ? 'End voice mode' : 'Speak with Tilly'}</small></span></button>
      <button onClick={() => onPanel('rook')}>Write</button><button onClick={() => onPanel('things')}>Things</button><button onClick={() => onPanel('journal')}>Journal</button><button onClick={() => onPanel('travel')}>Journey</button>
    </div>
    {introduction}
    {panel && <section className={styles.details} aria-label={titles[panel]}>
      <header><h2>{titles[panel]}</h2><button onClick={() => onPanel(null)}>Back to the room</button></header>
      <div ref={details} className={styles.detailsBody} tabIndex={-1} data-room-details>{panelContent}</div>
    </section>}
    {children}
  </div>;
}
