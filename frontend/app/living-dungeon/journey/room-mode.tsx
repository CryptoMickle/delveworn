'use client';
import { useEffect, useEffectEvent, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { enterFullscreen, exitFullscreen, fullscreenElement, standaloneDisplay } from './fullscreen';
import fullscreenStyles from './fullscreen.module.css';
import { ROOK_PORTRAIT } from '../mind/art';
import type { MobilePanel } from './mobile-sheet';
import type { MicrophoneStartupIssue } from './microphone-error';
import styles from './room-mode.module.css';
const titles: Record<MobilePanel, string> = { rook: 'Your idea', inspect: 'Look closer', things: 'People & things', journal: 'Your journal', travel: 'Your journey', menu: 'Help & options' };
export function RoomMode({ camera, onCamera, scene, children, panel, panelContent, onPanel, onLeave, onVoice, onStopVoice, onInterrupt, onRetry, retryIn, voiceActive, voiceState, voiceError, microphoneIssue, onMicrophoneHelp, heard, caption, outcome, notice, health, warning, introduction, goal, routes, actionActive, soundControls, queueStatus, moves }: {
  camera:{zoom:number;x:number;y:number};onCamera:(value:{zoom:number;x:number;y:number})=>void;scene: ReactNode; children?: ReactNode; panel: MobilePanel | null; panelContent: ReactNode; onPanel: (panel: MobilePanel | null) => void; onLeave: () => void;
  onVoice: () => void; onStopVoice: () => void; onInterrupt: () => void; onRetry?: () => void; retryIn: number; voiceActive: boolean; voiceState: string; voiceError: string; heard: string; caption: string; outcome: string; notice: string;
  microphoneIssue?: MicrophoneStartupIssue; onMicrophoneHelp?: () => void;
  health: string; warning: string; introduction: ReactNode; soundControls?: ReactNode; queueStatus?: ReactNode; moves?: ReactNode; goal: string; routes: string[]; actionActive: boolean;
}) {
  const root = useRef<HTMLDivElement>(null), details = useRef<HTMLDivElement>(null), toolbar = useRef<HTMLElement>(null), controls = useRef<HTMLDivElement>(null);
  const fullscreenHelp = useRef<HTMLDialogElement>(null), fullscreenTrigger = useRef<HTMLButtonElement>(null);
  const viewToolsId = useId();
  const viewTrigger = useRef<HTMLButtonElement>(null), viewTools = useRef<HTMLDivElement>(null);
  const [viewToolsOpen, setViewToolsOpen] = useState(false);
  const [interfaceSize, setInterfaceSize] = useState<'standard' | 'large'>('standard');
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { setInterfaceSize(localStorage.getItem('delveworn-desktop-ui-size-v1') === 'large' ? 'large' : 'standard'); } catch { /* Device preferences are optional. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function changeInterfaceSize(value: string) {
    const size = value === 'large' ? 'large' : 'standard';
    setInterfaceSize(size);
    try { localStorage.setItem('delveworn-desktop-ui-size-v1', size); } catch { /* Keep the choice for this visit. */ }
  }
  const [fullscreenError, setFullscreenError] = useState('');
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [fullscreenPending, setFullscreenPending] = useState(false);
  const escapeMode = useEffectEvent(()=>{
    if (viewToolsOpen) { setViewToolsOpen(false); viewTrigger.current?.focus({ preventScroll: true }); return; }
    onInterrupt();onPanel(null);
  });
  useEffect(() => {
    if (!viewToolsOpen) return;
    const dismissOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !viewTools.current?.contains(target) && !viewTrigger.current?.contains(target) && !fullscreenHelp.current?.contains(target)) setViewToolsOpen(false);
    };
    const closeHiddenDisclosure = () => { if (!viewTrigger.current?.getClientRects().length) setViewToolsOpen(false); };
    window.addEventListener('resize', closeHiddenDisclosure);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    return () => {
      window.removeEventListener('resize', closeHiddenDisclosure);
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
    };
  }, [viewToolsOpen]);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !fullscreenHelp.current?.open) { escapeMode(); } };
    document.addEventListener('keydown', escape);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', escape); };
  }, []);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const viewport = window.visualViewport;
    const resize = () => {
      // Follow Safari's visible area when its bars or the software keyboard move.
      // Keep native browser pinch zoom, rather than resizing content during zoom.
      const unzoomed = !viewport || Math.abs(viewport.scale - 1) < .01;
      const height = unzoomed ? viewport?.height ?? window.innerHeight : window.innerHeight;
      const top = unzoomed ? Math.max(0, viewport?.offsetTop ?? 0) : 0;
      node.style.setProperty('--room-visible-height', `${height}px`);
      node.style.setProperty('--room-visible-top', `${top}px`);
      node.style.height = `${height}px`; node.style.top = `${top}px`; node.style.bottom = 'auto';
    };
    const sync = () => { setNativeFullscreen(fullscreenElement() === node); setStandalone(standaloneDisplay()); resize(); };
    const display = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
    const frame = requestAnimationFrame(sync);
    document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
    display.addEventListener('change', sync); window.addEventListener('resize', resize);
    viewport?.addEventListener('resize', resize); viewport?.addEventListener('scroll', resize);
    return () => {
      cancelAnimationFrame(frame); document.removeEventListener('fullscreenchange', sync); document.removeEventListener('webkitfullscreenchange', sync);
      display.removeEventListener('change', sync); window.removeEventListener('resize', resize);
      viewport?.removeEventListener('resize', resize); viewport?.removeEventListener('scroll', resize);
    };
  }, []);
  // Text enlargement can wrap either bar. Keep the sheet above the actual
  // controls rather than assuming one fixed-height row.
  useEffect(() => {
    const sceneHeader = root.current?.querySelector('[data-room-canvas]')?.firstElementChild;
    const update = () => {
      root.current?.style.setProperty('--room-scene-header-height', `${sceneHeader?.getBoundingClientRect().height ?? 32}px`);
      root.current?.style.setProperty('--room-toolbar-height', `${toolbar.current?.getBoundingClientRect().height ?? 48}px`);
      root.current?.style.setProperty('--room-controls-height', `${controls.current?.getBoundingClientRect().height ?? 67}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    if (toolbar.current) observer.observe(toolbar.current);
    if (controls.current) observer.observe(controls.current);
    if (sceneHeader) observer.observe(sceneHeader);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (panel) { details.current?.scrollTo(0, 0); details.current?.focus({ preventScroll: true }); } }, [panel]);
  async function fullscreen() {
    if (!root.current || fullscreenPending) return;
    setFullscreenPending(true); setFullscreenError('');
    try {
      if (fullscreenElement() === root.current) await exitFullscreen();
      else if (!await enterFullscreen(root.current)) fullscreenHelp.current?.showModal();
    } catch {
      setFullscreenError('This browser could not enter fullscreen. Your journey has not changed.');
      fullscreenHelp.current?.showModal();
    } finally { setFullscreenPending(false); }
  }
  function leaveRoomView() {
    if (fullscreenElement() === root.current) void exitFullscreen().catch(() => undefined);
    onLeave();
  }
  return <div ref={root} className={styles.roomMode} style={{"--room-zoom":camera.zoom,"--room-x":`${camera.x}%`,"--room-y":`${camera.y}%`} as CSSProperties} data-room-mode="immersive" data-campaign-controls={moves ? true : undefined} data-ui-size={interfaceSize} data-voice-active={voiceActive} data-panel-open={Boolean(panel)} data-display-mode={nativeFullscreen ? 'fullscreen' : standalone ? 'standalone' : 'browser'}>
    <header ref={toolbar} className={styles.toolbar}>
      <b>The Living Dungeon</b>
      <span className={styles.health}><span className={styles.fullHealth}>{health}</span><span className={styles.compactHealth} aria-label={health}>{health.replace('Health ', '')}</span></span>
      <button onClick={() => { setViewToolsOpen(false); onPanel('menu'); }} aria-label="Help and options">Help</button>
      <button ref={viewTrigger} className={styles.viewToggle} aria-label="View controls" aria-expanded={viewToolsOpen} aria-controls={viewToolsId} onClick={() => setViewToolsOpen(open => !open)}>View</button>
      <div ref={viewTools} id={viewToolsId} className={styles.viewTools} data-open={viewToolsOpen} role="group" aria-label="Room display options">
        {(!standalone || nativeFullscreen) && <button ref={fullscreenTrigger} onClick={fullscreen} disabled={fullscreenPending}>{nativeFullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>}
        <button onClick={leaveRoomView}>Page view</button>
        {soundControls && <details className={styles.soundOptions}><summary>Sound settings</summary>{soundControls}</details>}<label className={styles.interfaceSize}>Interface size<select value={interfaceSize} onChange={event => changeInterfaceSize(event.target.value)}><option value="standard">Standard</option><option value="large">Large</option></select></label>
        <div className={styles.camera}>
          <button onClick={()=>onCamera({...camera,zoom:Math.min(2,camera.zoom+.25)})} aria-label="Zoom in">+</button>
          <button onClick={()=>onCamera({zoom:1,x:50,y:50})} aria-label="Show the whole room">Fit</button>
          <button onClick={()=>onCamera({...camera,zoom:Math.max(1,camera.zoom-.25)})} aria-label="Zoom out">−</button>
        </div>
      </div>
      {(voiceActive || actionActive) && <button className={voiceActive ? undefined : styles.desktopStop} onClick={onInterrupt} aria-label="Stop current action">Stop</button>}
    </header>
    <div className={styles.stage} tabIndex={0} aria-label="Room view and camera">{scene}</div>
    <section className={styles.readout} aria-label="What matters now">
      {moves}
      {warning && <p className={styles.warning}>{warning}</p>}
      {voiceError && (microphoneIssue ? <div className={styles.voiceProblem} role="group" aria-label="Voice input problem" data-microphone-issue={microphoneIssue}>
        <p role="alert">{voiceError}</p>
        <div className={styles.voiceProblemActions}>
          {microphoneIssue !== 'unsupported' && <button onClick={onVoice} aria-label="Try microphone again">Try again</button>}
          {onMicrophoneHelp && <button onClick={onMicrophoneHelp}>Microphone help</button>}
          <button onClick={()=>{onStopVoice();onPanel('rook');}}>Write instead</button>
        </div>
      </div> : <p role="alert">{voiceError}</p>)}{onRetry && <button onClick={onRetry} disabled={retryIn>0}>{retryIn>0?`Retry in ${retryIn}s`:'Retry kept request'}</button>}
      {notice && <p role="status">{notice}</p>}
      {!moves && <div className={styles.objective} aria-label="Current situation"><small>IN THIS ROOM</small><p>{goal}</p>{routes.length > 0 && <button onClick={() => onPanel('travel')} className={styles.routeSummary}><span>Ways onward</span><span>{routes.join(' · ')}</span><small>Review routes and consequences →</small></button>}</div>}
      {queueStatus}
      {heard && <p className={styles.heard}>Heard: “{heard}”</p>}
      {!notice && (!moves || outcome !== goal || caption) && <p role="status" className={outcome !== goal ? undefined : styles.repeatedGoal}>{outcome || caption || 'Look around, then tell Tilly what you want to try.'}</p>}
      {voiceActive && voiceState === 'Speaking' && caption && <div className={styles.spokenReply} aria-label="Tilly’s spoken reply"><small>TILLY</small><p>{caption}</p></div>}
    </section>
    <div ref={controls} className={styles.controls}>
      <button className={styles.voice} onClick={voiceActive ? onStopVoice : onVoice} aria-label={voiceActive ? 'End voice mode' : 'Start voice play'} data-voice-state={voiceState}><Image src={ROOK_PORTRAIT} alt="" width={44} height={44}/><span>{voiceActive ? voiceState : 'Start voice play'}<small>{voiceActive ? 'End voice mode' : 'Pause to send · AI voice'}</small></span></button>
      <button onClick={() => onPanel('rook')}>Write</button><button onClick={() => onPanel('things')}>Things</button><button onClick={() => onPanel('journal')}>Journal</button><button onClick={() => onPanel('travel')}>Journey</button>
    </div>
    {introduction}
    {panel && <section className={styles.details} aria-label={titles[panel]}>
      <header><h2>{titles[panel]}</h2><button onClick={() => onPanel(null)}>Back to the room</button><p className={styles.panelSituation}>{warning || goal}</p></header>
      <div ref={details} className={styles.detailsBody} tabIndex={-1} data-room-details>{panelContent}</div>
    </section>}
    <dialog ref={fullscreenHelp} className={fullscreenStyles.help} aria-labelledby="fullscreen-help-title" onClose={() => fullscreenTrigger.current?.focus({ preventScroll: true })}>
      <h2 id="fullscreen-help-title">Play without browser bars</h2>
      {fullscreenError && <p role="alert">{fullscreenError}</p>}
      <p>On iPhone, open Living Dungeon from the Home Screen to play without Safari’s address and tab bars.</p>
      <p>Back up your journeys first. Safari and the Home Screen app keep separate progress; your current journey stays here.</p>
      <p>The setup page explains how to save a backup, add the app and restore your journeys. Internet access is still needed for Tilly.</p>
      <div className={fullscreenStyles.actions}><Link href="/living-dungeon/install">Home Screen setup</Link><button onClick={() => fullscreenHelp.current?.close()}>Keep playing here</button></div>
    </dialog>
    {children}
  </div>;
}
