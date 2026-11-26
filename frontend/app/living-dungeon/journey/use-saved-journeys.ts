"use client";
import { useEffect, useState } from "react";
import { ARCHIVED_JOURNEYS, savedJourneys, type SavedJourneys } from "./saved-journeys";
import { CAMPAIGN_SAVE_KEY } from "./save-keys";

const journeySlots = new Set<string>([CAMPAIGN_SAVE_KEY, ...ARCHIVED_JOURNEYS.flatMap(slot => slot.keys)]);

export function useSavedJourneys() {
  const [saved, setSaved] = useState<SavedJourneys | null>(null);
  useEffect(() => {
    let frame: number | null = null;
    function scheduleRead() {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const next = savedJourneys(() => window.localStorage);
        setSaved(previous => previous && previous.campaign === next.campaign && previous.unavailable === next.unavailable
          && ARCHIVED_JOURNEYS.every(({ field }) => previous[field] === next[field]) ? previous : next);
      });
    }
    function onStorage(event: StorageEvent) {
      if (event.key === null || journeySlots.has(event.key)) scheduleRead();
    }
    scheduleRead();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", scheduleRead);
    window.addEventListener("pageshow", scheduleRead);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", scheduleRead);
      window.removeEventListener("pageshow", scheduleRead);
    };
  }, []);
  return saved;
}
