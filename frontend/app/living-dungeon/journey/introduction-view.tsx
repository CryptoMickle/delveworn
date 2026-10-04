'use client';
import { useEffect, useState } from 'react';
import { INTRODUCTION_KEY, INTRODUCTION_STEPS, introductionCopy } from './introduction';
import styles from './room-mode.module.css';
export function useIntroduction(ready: boolean, fresh: boolean) {
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => {
      try { if (fresh && localStorage.getItem(INTRODUCTION_KEY) !== 'seen') setStep(0); } catch { if (fresh) setStep(0); }
    });
    return () => cancelAnimationFrame(frame);
    // A first arrival, not every turn or return to the room.
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  function close() { setStep(null); try { localStorage.setItem(INTRODUCTION_KEY, 'seen'); } catch { /* Guidance never requires saving. */ } }
  return { step, open: () => setStep(0), close, next: () => step === 2 ? close() : setStep(value => value === null ? 0 : Math.min(2, value + 1)), previous: () => setStep(value => Math.max(0, (value ?? 0) - 1)) };
}
export function Introduction({ step, handsFree, practice, onNext, onSkip, onRead }: { step: number | null; handsFree: boolean; practice: boolean; onNext: () => void; onSkip: () => void; onRead?: (text: string) => void }) {
  if (step === null) return null;
  const copy = introductionCopy(INTRODUCTION_STEPS[step], handsFree);
  return <section className={styles.introduction} aria-label="How to play" data-introduction-step={step}>
    <div className={styles.introductionContent}><small>HOW TO PLAY · {step + 1} OF 3</small><h2>{copy.title}</h2><p>{copy.text}</p>{copy.control && <p>{copy.control}</p>}
    {practice && step === 0 && <small>Separate practice save. Other journeys are unchanged.</small>}</div>
    <div className={styles.introductionActions}><button aria-label={step === 2 ? "Start playing" : "Continue introduction"} onClick={onNext}>{step === 2 ? 'Start playing' : 'Continue'}</button>{onRead && <button onClick={() => onRead([copy.text,copy.control].filter(Boolean).join(' '))}>Hear this</button>}<button aria-label="Skip introduction" onClick={onSkip}>Skip</button></div>
  </section>;
}
