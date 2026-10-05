"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/** Keep a rendering's CSS animations at the same visible phase when playback
 * changes their duration. This adjusts presentation clocks only, never saves. */
export function useAnimationPhase<T extends Element>(ref: RefObject<T | null>, speed: number, stamp: string | number = "") {
  const timings = useRef(new Map<Animation, number>());
  useLayoutEffect(() => {
    const next = new Map<Animation, number>();
    for (const animation of ref.current?.getAnimations({ subtree: true }) ?? []) {
      const duration = Number(animation.effect?.getTiming().duration);
      if (!Number.isFinite(duration) || duration <= 0) continue;
      const previous = timings.current.get(animation), time = Number(animation.currentTime);
      if (previous && previous !== duration && Number.isFinite(time)) animation.currentTime = time * duration / previous;
      next.set(animation, duration);
    }
    timings.current = next;
  }, [ref, speed, stamp]);
}
