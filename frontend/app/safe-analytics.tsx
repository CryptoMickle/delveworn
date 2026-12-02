"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Analytics, type BeforeSend } from "@vercel/analytics/next";
import { sanitizeAnalyticsEvent } from "./analytics-url";
import {
  clearAnalyticsMarkers, getAnalyticsConsent, hasAnalyticsConsent,
  saveAnalyticsConsent, subscribeAnalyticsConsent, type AnalyticsChoice,
} from "./analytics-consent";
import styles from "./privacy-settings.module.css";

// This guard remains effective after withdrawal even if the downloaded Vercel
// script still has navigation listeners. Rejected events are never queued.
const beforeSend: BeforeSend = (event) => hasAnalyticsConsent() ? sanitizeAnalyticsEvent(event) : null;
const serverConsent = () => null;

export function SafeAnalytics() {
  const consent = useSyncExternalStore(subscribeAnalyticsConsent, getAnalyticsConsent, serverConsent);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const visible = opened || consent === null;

  useEffect(() => {
    if (consent !== "granted") clearAnalyticsMarkers();
  }, [consent]);

  useEffect(() => {
    if (opened) heading.current?.focus();
  }, [opened]);

  function choose(choice: AnalyticsChoice) {
    if (!saveAnalyticsConsent(choice)) {
      setOpened(true);
      setError("Analytics is off in this tab, but your browser could not save this choice for future visits.");
      return;
    }
    setError("");
    setOpened(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  return <>
    {consent === "granted" ? <Analytics beforeSend={beforeSend} /> : null}
    <div className={styles.footer}>
      <button ref={trigger} type="button" aria-expanded={visible} aria-controls="privacy-settings"
        onClick={() => setOpened(true)}>Privacy settings</button>
    </div>
    {visible ? <section id="privacy-settings" className={styles.panel} aria-labelledby="privacy-heading">
      <h2 id="privacy-heading" ref={heading} tabIndex={-1}>Storage & analytics</h2>
      <p>Delveworn stores and reads game progress and settings on this device so you can resume later.
        This storage is needed for those features and works even if you decline analytics.</p>
      <p>With your permission, we also use <strong>Vercel Analytics</strong> to measure visits and game events,
        including starts, finishes and return visits. Analytics is optional.</p>
      <div className={styles.actions}>
        <button type="button" onClick={() => choose("granted")}>Allow analytics</button>
        <button type="button" onClick={() => choose("denied")}>Decline analytics</button>
      </div>
      {error ? <p role="alert">{error}</p> : null}
      <details className={styles.details}>
        <summary>What is stored and shared?</summary>
        <p><strong>Game storage:</strong> saved progress and preferences stay in this browser until you reset them,
          clear site data or the browser removes them. Clearing site data can erase saved games.
          This choice does not control game saves, wallet features or AI requests you initiate.</p>
        <p><strong>Optional analytics:</strong> Vercel receives page addresses without query strings or fragments,
          referrers, browser and device information, approximate location and game events.
          Network requests also expose your IP address to Vercel. We do not include your free-text game input
          or wallet address in our analytics event properties.</p>
        <p>With permission, local markers record which weekly challenges you started or finished so we can
          count starts, completions and return visits. These are separate from your saved games.</p>
        <p>We remember your choice and when you made it for 180 days. You can withdraw permission at any time
          through Privacy settings. This stops future analytics and removes local analytics markers without
          deleting saved games. It does not undo statistics already sent.</p>
        <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noreferrer">Vercel analytics privacy information</a>
      </details>
      {opened && consent !== null ? <button type="button" className={styles.close}
        onClick={() => { setOpened(false); trigger.current?.focus(); }}>Close settings</button> : null}
    </section> : null}
  </>;
}
