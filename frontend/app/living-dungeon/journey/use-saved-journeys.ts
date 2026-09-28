"use client";
import { useEffect, useState } from "react";
import { savedJourneys, type SavedJourneys } from "./saved-journeys";
export function useSavedJourneys() {
  const [saved, setSaved] = useState<SavedJourneys | null>(null);
  useEffect(() => {
    const read = () => setSaved(savedJourneys(() => window.localStorage));
    const frame = requestAnimationFrame(read);
    window.addEventListener("storage", read); window.addEventListener("focus", read);
    window.addEventListener("pageshow", read);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("storage", read); window.removeEventListener("focus", read); window.removeEventListener("pageshow", read); };
  }, []);
  return saved;
}
